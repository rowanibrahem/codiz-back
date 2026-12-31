import { and, desc, eq, ilike, inArray, or, sql, SQL } from 'drizzle-orm';
import { cohorts, db, enrollments, getTxDb, payments, tracks, users } from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { AuthUser } from '../../types/auth';
import { isPgErrorCode } from '../training/training.helpers';
import {
  SerializedCohortWithStats,
  serializeCohortWithStats,
} from '../training/training.serializers';
import { CreateCohortInput, ListCohortsQuery, UpdateCohortInput } from './cohorts.schemas';

async function verifyTrackExists(trackId: string) {
  const [track] = await db.select().from(tracks).where(eq(tracks.id, trackId)).limit(1);
  if (!track) {
    throw new AppError(404, 'Track not found', 'TRACK_NOT_FOUND');
  }
  return track;
}

async function verifyMentorUser(mentorId: string) {
  const [mentor] = await db.select().from(users).where(eq(users.id, mentorId)).limit(1);
  if (!mentor) {
    throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
  }
  if (mentor.role !== 'mentor') {
    throw new AppError(400, 'Selected user is not a mentor', 'INVALID_MENTOR');
  }
  return mentor;
}

async function hydrateCohortsWithStats(
  rows: Array<{
    cohort: typeof cohorts.$inferSelect;
    track: typeof tracks.$inferSelect;
    mentor: typeof users.$inferSelect;
  }>
): Promise<SerializedCohortWithStats[]> {
  if (rows.length === 0) return [];

  const cohortIds = rows.map((r) => r.cohort.id);

  const [enrollmentRows, paymentSums] = await Promise.all([
    db
      .select({
        cohortId: enrollments.cohortId,
        basePrice: enrollments.basePrice,
        discountAmount: enrollments.discountAmount,
        status: enrollments.status,
      })
      .from(enrollments)
      .where(inArray(enrollments.cohortId, cohortIds)),
    db
      .select({
        cohortId: payments.cohortId,
        grossCollected: sql<number>`coalesce(sum(case when ${payments.type} = 'payment' then ${payments.amount} else 0 end), 0)::double precision`,
        totalRefunded: sql<number>`coalesce(sum(case when ${payments.type} = 'refund' then ${payments.amount} else 0 end), 0)::double precision`,
      })
      .from(payments)
      .where(inArray(payments.cohortId, cohortIds))
      .groupBy(payments.cohortId),
  ]);

  const statsMap = new Map<
    string,
    { studentsCount: number; totalNet: number; totalCollected: number }
  >();

  for (const id of cohortIds) {
    statsMap.set(id, { studentsCount: 0, totalNet: 0, totalCollected: 0 });
  }

  for (const e of enrollmentRows) {
    const stat = statsMap.get(e.cohortId);
    if (!stat) continue;
    stat.studentsCount += 1;
    if (e.status !== 'dropped') {
      stat.totalNet += Math.max(0, e.basePrice - e.discountAmount);
    }
  }

  for (const p of paymentSums) {
    const stat = statsMap.get(p.cohortId);
    if (!stat) continue;
    const grossCollected = Number(p.grossCollected) || 0;
    const totalRefunded = Number(p.totalRefunded) || 0;
    stat.totalCollected = Math.max(0, Math.round((grossCollected - totalRefunded + Number.EPSILON) * 100) / 100);
  }

  return rows.map((row) => {
    const stat = statsMap.get(row.cohort.id) ?? {
      studentsCount: 0,
      totalNet: 0,
      totalCollected: 0,
    };
    return serializeCohortWithStats({
      cohort: row.cohort,
      track: row.track,
      mentor: row.mentor,
      studentsCount: stat.studentsCount,
      totalNet: stat.totalNet,
      totalCollected: stat.totalCollected,
    });
  });
}

async function getCohortWithStatsById(id: string): Promise<SerializedCohortWithStats> {
  const rows = await db
    .select({
      cohort: cohorts,
      track: tracks,
      mentor: users,
    })
    .from(cohorts)
    .innerJoin(tracks, eq(cohorts.trackId, tracks.id))
    .innerJoin(users, eq(cohorts.mentorId, users.id))
    .where(eq(cohorts.id, id))
    .limit(1);

  if (rows.length === 0) {
    throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
  }

  const [hydrated] = await hydrateCohortsWithStats(rows);
  return hydrated!;
}

export async function listCohorts(actor: AuthUser, query: ListCohortsQuery) {
  const conditions: SQL[] = [];

  if (actor.role === 'mentor') {
    conditions.push(eq(cohorts.mentorId, actor.id));
  } else if (actor.role === 'student') {
    const studentEnrollments = await db
      .select({ cohortId: enrollments.cohortId })
      .from(enrollments)
      .where(eq(enrollments.studentId, actor.id));

    const enrolledCohortIds = [...new Set(studentEnrollments.map((e) => e.cohortId))];
    if (enrolledCohortIds.length === 0) {
      return { cohorts: [] };
    }
    conditions.push(inArray(cohorts.id, enrolledCohortIds));
  }

  if (query.trackId) {
    conditions.push(eq(cohorts.trackId, query.trackId));
  }

  if (query.status) {
    conditions.push(eq(cohorts.status, query.status));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(
      ilike(cohorts.name, pattern),
      ilike(cohorts.nameAr, pattern),
      ilike(tracks.name, pattern),
      ilike(tracks.nameAr, pattern),
      ilike(tracks.code, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }

  const rows = await db
    .select({
      cohort: cohorts,
      track: tracks,
      mentor: users,
    })
    .from(cohorts)
    .innerJoin(tracks, eq(cohorts.trackId, tracks.id))
    .innerJoin(users, eq(cohorts.mentorId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(cohorts.startDate), desc(cohorts.createdAt));

  return { cohorts: await hydrateCohortsWithStats(rows) };
}

export async function createCohort(input: CreateCohortInput) {
  const [track, mentor] = await Promise.all([
    verifyTrackExists(input.trackId),
    verifyMentorUser(input.mentorId),
  ]);

  const [created] = await db
    .insert(cohorts)
    .values({
      trackId: input.trackId,
      name: input.name,
      nameAr: input.nameAr,
      mentorId: input.mentorId,
      basePrice: input.basePrice,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'Failed to create cohort', 'INTERNAL_SERVER_ERROR');
  }

  return {
    cohort: serializeCohortWithStats({
      cohort: created,
      track,
      mentor,
      studentsCount: 0,
      totalNet: 0,
      totalCollected: 0,
    }),
  };
}

export async function updateCohort(id: string, input: UpdateCohortInput) {
  const [existing] = await db.select().from(cohorts).where(eq(cohorts.id, id)).limit(1);
  if (!existing) {
    throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
  }

  const nextStartDate = input.startDate ?? existing.startDate;
  const nextEndDate = input.endDate ?? existing.endDate;
  if (nextEndDate < nextStartDate) {
    throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR', {
      endDate: ['End date cannot be earlier than start date'],
    });
  }

  if (input.trackId && input.trackId !== existing.trackId) {
    await verifyTrackExists(input.trackId);
  }
  if (input.mentorId && input.mentorId !== existing.mentorId) {
    await verifyMentorUser(input.mentorId);
  }

  const now = new Date();
  const updatePayload: Partial<typeof cohorts.$inferInsert> = {
    updatedAt: now,
  };
  if (input.trackId !== undefined) updatePayload.trackId = input.trackId;
  if (input.name !== undefined) updatePayload.name = input.name;
  if (input.nameAr !== undefined) updatePayload.nameAr = input.nameAr;
  if (input.mentorId !== undefined) updatePayload.mentorId = input.mentorId;
  if (input.basePrice !== undefined) updatePayload.basePrice = input.basePrice;
  if (input.startDate !== undefined) updatePayload.startDate = input.startDate;
  if (input.endDate !== undefined) updatePayload.endDate = input.endDate;
  if (input.status !== undefined) updatePayload.status = input.status;

  if (input.basePrice !== undefined && input.basePrice !== existing.basePrice) {
    await getTxDb().transaction(async (tx) => {
      await tx.update(cohorts).set(updatePayload).where(eq(cohorts.id, id));
      await tx
        .update(enrollments)
        .set({ basePrice: input.basePrice!, updatedAt: now })
        .where(
          and(eq(enrollments.cohortId, id), eq(enrollments.hasCustomPrice, false))
        );
    });
  } else {
    await db.update(cohorts).set(updatePayload).where(eq(cohorts.id, id));
  }

  return { cohort: await getCohortWithStatsById(id) };
}

export async function deleteCohort(id: string) {
  const [existing] = await db
    .select({ id: cohorts.id })
    .from(cohorts)
    .where(eq(cohorts.id, id))
    .limit(1);

  if (!existing) {
    throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
  }

  const [linkedEnrollment] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(eq(enrollments.cohortId, id))
    .limit(1);

  if (linkedEnrollment) {
    throw new AppError(
      409,
      'Cannot delete cohort because it still has enrolled students',
      'COHORT_HAS_ENROLLMENTS'
    );
  }

  try {
    await db.delete(cohorts).where(eq(cohorts.id, id));
  } catch (error) {
    if (isPgErrorCode(error, '23503')) {
      throw new AppError(
        409,
        'Cannot delete cohort because it has linked financial or training records',
        'COHORT_HAS_DEPENDENCIES'
      );
    }
    throw error;
  }

  return { message: 'Cohort deleted successfully', id };
}
