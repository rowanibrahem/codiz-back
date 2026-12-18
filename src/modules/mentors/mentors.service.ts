import bcrypt from 'bcryptjs';
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import { cohorts, db, enrollments, users } from '../../db';
import { AppError } from '../../middleware/errorHandler';
import {
  generateAvatarInitials,
  isPgErrorCode,
  normalizeEmail,
} from '../training/training.helpers';
import { SerializedMentor, serializeMentor } from '../training/training.serializers';
import { CreateMentorInput, UpdateMentorInput } from './mentors.schemas';

async function getMentorCountsMap(
  mentorIds: string[]
): Promise<Map<string, { cohortsCount: number; studentsCount: number }>> {
  const countsMap = new Map<string, { cohortsCount: number; studentsCount: number }>();
  if (mentorIds.length === 0) return countsMap;

  for (const id of mentorIds) {
    countsMap.set(id, { cohortsCount: 0, studentsCount: 0 });
  }

  const [cohortCounts, studentCounts] = await Promise.all([
    db
      .select({
        mentorId: cohorts.mentorId,
        count: sql<number>`count(*)::int`,
      })
      .from(cohorts)
      .where(inArray(cohorts.mentorId, mentorIds))
      .groupBy(cohorts.mentorId),
    db
      .select({
        mentorId: enrollments.mentorId,
        count: sql<number>`count(*)::int`,
      })
      .from(enrollments)
      .where(inArray(enrollments.mentorId, mentorIds))
      .groupBy(enrollments.mentorId),
  ]);

  for (const row of cohortCounts) {
    const entry = countsMap.get(row.mentorId);
    if (entry) entry.cohortsCount = Number(row.count) || 0;
  }

  for (const row of studentCounts) {
    const entry = countsMap.get(row.mentorId);
    if (entry) entry.studentsCount = Number(row.count) || 0;
  }

  return countsMap;
}

export async function listMentors(): Promise<{ mentors: SerializedMentor[] }> {
  const mentorRows = await db
    .select()
    .from(users)
    .where(eq(users.role, 'mentor'))
    .orderBy(asc(users.name));

  const countsMap = await getMentorCountsMap(mentorRows.map((m) => m.id));

  return {
    mentors: mentorRows.map((m) =>
      serializeMentor(m, countsMap.get(m.id) ?? { cohortsCount: 0, studentsCount: 0 })
    ),
  };
}

export async function createMentor(input: CreateMentorInput): Promise<{ mentor: SerializedMentor }> {
  const email = normalizeEmail(input.email);

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.initialPassword, 12);
  const avatarInitials = generateAvatarInitials(input.name);

  try {
    const [created] = await db
      .insert(users)
      .values({
        name: input.name,
        nameAr: input.nameAr,
        email,
        passwordHash,
        role: 'mentor',
        phone: input.phone ?? null,
        specialty: input.specialty,
        specialtyAr: input.specialtyAr,
        avatarInitials,
        mustChangePassword: true,
      })
      .returning();

    if (!created) {
      throw new AppError(500, 'Failed to create mentor', 'INTERNAL_SERVER_ERROR');
    }

    return {
      mentor: serializeMentor(created, { cohortsCount: 0, studentsCount: 0 }),
    };
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

export async function updateMentor(
  id: string,
  input: UpdateMentorInput
): Promise<{ mentor: SerializedMentor }> {
  const [existing] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), eq(users.role, 'mentor')))
    .limit(1);

  if (!existing) {
    throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
  }

  const updatePayload: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) {
    updatePayload.name = input.name;
    updatePayload.avatarInitials = generateAvatarInitials(input.name);
  }
  if (input.nameAr !== undefined) updatePayload.nameAr = input.nameAr;
  if (input.phone !== undefined) updatePayload.phone = input.phone;
  if (input.specialty !== undefined) updatePayload.specialty = input.specialty;
  if (input.specialtyAr !== undefined) updatePayload.specialtyAr = input.specialtyAr;

  if (input.email !== undefined) {
    const email = normalizeEmail(input.email);
    if (email !== existing.email) {
      const [conflict] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, email), ne(users.id, id)))
        .limit(1);

      if (conflict) {
        throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
      }
      updatePayload.email = email;
    }
  }

  try {
    const [updated] = await db
      .update(users)
      .set(updatePayload)
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
    }

    const countsMap = await getMentorCountsMap([id]);
    return {
      mentor: serializeMentor(updated, countsMap.get(id) ?? { cohortsCount: 0, studentsCount: 0 }),
    };
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

export async function deleteMentor(id: string) {
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, id), eq(users.role, 'mentor')))
    .limit(1);

  if (!existing) {
    throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
  }

  const [activeCohort] = await db
    .select({ id: cohorts.id, name: cohorts.name })
    .from(cohorts)
    .where(and(eq(cohorts.mentorId, id), eq(cohorts.status, 'active')))
    .limit(1);

  if (activeCohort) {
    throw new AppError(
      409,
      `Cannot delete mentor while assigned to active cohort "${activeCohort.name}". Reassign the cohort to another mentor first.`,
      'MENTOR_HAS_ACTIVE_COHORTS'
    );
  }

  try {
    await db.delete(users).where(eq(users.id, id));
  } catch (error) {
    if (isPgErrorCode(error, '23503')) {
      throw new AppError(
        409,
        'Cannot delete mentor because they are linked to existing cohorts, student enrollments, or payouts',
        'MENTOR_HAS_DEPENDENCIES'
      );
    }
    throw error;
  }

  return { message: 'Mentor deleted successfully', id };
}
