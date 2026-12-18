import { and, desc, eq, inArray, isNull, or, SQL } from 'drizzle-orm';
import { announcements, cohorts, db, enrollments, users } from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { AuthUser } from '../../types/auth';
import {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
} from './announcements.schemas';
import {
  SerializedAnnouncement,
  serializeAnnouncement,
} from './announcements.serializers';

export async function listAnnouncements(
  actor: AuthUser,
  query: ListAnnouncementsQuery
): Promise<{ announcements: SerializedAnnouncement[] }> {
  const conditions: SQL[] = [];

  if (actor.role === 'mentor') {
    const scopeCond = or(
      isNull(announcements.cohortId),
      eq(cohorts.mentorId, actor.id)
    );
    if (scopeCond) conditions.push(scopeCond);
  } else if (actor.role === 'student') {
    const studentEnrollments = await db
      .select({ cohortId: enrollments.cohortId })
      .from(enrollments)
      .where(eq(enrollments.studentId, actor.id));

    const cohortIds = Array.from(new Set(studentEnrollments.map((e) => e.cohortId)));

    if (cohortIds.length === 0) {
      conditions.push(isNull(announcements.cohortId));
    } else {
      const scopeCond = or(
        isNull(announcements.cohortId),
        inArray(announcements.cohortId, cohortIds)
      );
      if (scopeCond) conditions.push(scopeCond);
    }
  }

  if (query.cohortId) {
    conditions.push(eq(announcements.cohortId, query.cohortId));
  }

  const rows = await db
    .select({
      announcement: announcements,
      author: {
        id: users.id,
        name: users.name,
        nameAr: users.nameAr,
        role: users.role,
      },
      cohort: {
        id: cohorts.id,
        name: cohorts.name,
        nameAr: cohorts.nameAr,
      },
    })
    .from(announcements)
    .innerJoin(users, eq(announcements.authorId, users.id))
    .leftJoin(cohorts, eq(announcements.cohortId, cohorts.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(announcements.createdAt));

  return {
    announcements: rows.map((row) =>
      serializeAnnouncement({
        announcement: row.announcement,
        author: row.author,
        cohort: row.cohort?.id ? row.cohort : null,
      })
    ),
  };
}

export async function createAnnouncement(
  actor: AuthUser,
  input: CreateAnnouncementInput
): Promise<{ announcement: SerializedAnnouncement }> {
  let targetCohort: { id: string; name: string; nameAr: string; mentorId: string } | null = null;

  if (input.cohortId !== null) {
    const [cohort] = await db
      .select({
        id: cohorts.id,
        name: cohorts.name,
        nameAr: cohorts.nameAr,
        mentorId: cohorts.mentorId,
      })
      .from(cohorts)
      .where(eq(cohorts.id, input.cohortId))
      .limit(1);

    if (!cohort) {
      throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
    }

    if (actor.role === 'mentor' && cohort.mentorId !== actor.id) {
      throw new AppError(
        403,
        'Access denied. You can only post announcements for your assigned cohorts or globally',
        'FORBIDDEN'
      );
    }

    targetCohort = cohort;
  }

  const [author] = await db
    .select({
      id: users.id,
      name: users.name,
      nameAr: users.nameAr,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, actor.id))
    .limit(1);

  if (!author) {
    throw new AppError(401, 'Authenticated user not found', 'UNAUTHORIZED');
  }

  const [created] = await db
    .insert(announcements)
    .values({
      cohortId: input.cohortId,
      title: input.title,
      body: input.body,
      authorId: actor.id,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'Failed to create announcement', 'INTERNAL_SERVER_ERROR');
  }

  return {
    announcement: serializeAnnouncement({
      announcement: created,
      author,
      cohort: targetCohort
        ? {
            id: targetCohort.id,
            name: targetCohort.name,
            nameAr: targetCohort.nameAr,
          }
        : null,
    }),
  };
}

export async function deleteAnnouncement(
  actor: AuthUser,
  announcementId: string
): Promise<{ message: string; id: string }> {
  const [existing] = await db
    .select()
    .from(announcements)
    .where(eq(announcements.id, announcementId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, 'Announcement not found', 'ANNOUNCEMENT_NOT_FOUND');
  }

  if (actor.role === 'mentor' && existing.authorId !== actor.id) {
    throw new AppError(
      403,
      'Access denied. Mentors can only delete announcements they created',
      'FORBIDDEN'
    );
  }

  const [deleted] = await db
    .delete(announcements)
    .where(eq(announcements.id, announcementId))
    .returning({ id: announcements.id });

  if (!deleted) {
    throw new AppError(404, 'Announcement not found', 'ANNOUNCEMENT_NOT_FOUND');
  }

  return {
    message: 'Announcement deleted successfully',
    id: deleted.id,
  };
}
