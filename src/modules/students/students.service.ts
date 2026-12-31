import bcrypt from 'bcryptjs';
import { and, desc, eq, ilike, inArray, ne, or, sql, SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
  cohorts,
  db,
  enrollments,
  getTxDb,
  payments,
  sessionAttendance,
  sessions,
  taskAssignees,
  tasks,
  tracks,
  users,
} from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { AuthUser } from '../../types/auth';
import { serializeUser } from '../auth/auth.serializer';
import {
  generateAvatarInitials,
  isPgErrorCode,
  normalizeEmail,
  todayIsoDate,
} from '../training/training.helpers';
import {
  calculateFinanceSummary,
  serializeCohort,
  serializeEnrollment,
  serializePaymentsWithUrls,
  SerializedStudentListItem,
  serializeStudentListItem,
  serializeTrack,
} from '../training/training.serializers';
import {
  CreateStudentInput,
  ListStudentsQuery,
  UpdateStudentInput,
} from './students.schemas';

const studentUsers = alias(users, 'student_user');
const mentorUsers = alias(users, 'mentor_user');

async function getPaidBreakdownMap(
  enrollmentIds: string[]
): Promise<Map<string, { grossPaid: number; totalRefunded: number }>> {
  const map = new Map<string, { grossPaid: number; totalRefunded: number }>();
  if (enrollmentIds.length === 0) return map;

  const rows = await db
    .select({
      enrollmentId: payments.enrollmentId,
      grossPaid: sql<number>`coalesce(sum(case when ${payments.type} = 'payment' then ${payments.amount} else 0 end), 0)::double precision`,
      totalRefunded: sql<number>`coalesce(sum(case when ${payments.type} = 'refund' then ${payments.amount} else 0 end), 0)::double precision`,
    })
    .from(payments)
    .where(inArray(payments.enrollmentId, enrollmentIds))
    .groupBy(payments.enrollmentId);

  for (const row of rows) {
    map.set(row.enrollmentId, {
      grossPaid: Number(row.grossPaid) || 0,
      totalRefunded: Number(row.totalRefunded) || 0,
    });
  }
  return map;
}

async function fetchJoinedEnrollment(enrollmentId: string) {
  const [row] = await db
    .select({
      enrollment: enrollments,
      student: studentUsers,
      cohort: cohorts,
      track: tracks,
      mentor: mentorUsers,
    })
    .from(enrollments)
    .innerJoin(studentUsers, eq(enrollments.studentId, studentUsers.id))
    .innerJoin(cohorts, eq(enrollments.cohortId, cohorts.id))
    .innerJoin(tracks, eq(cohorts.trackId, tracks.id))
    .innerJoin(mentorUsers, eq(enrollments.mentorId, mentorUsers.id))
    .where(eq(enrollments.id, enrollmentId))
    .limit(1);

  return row;
}

export async function listStudents(
  actor: AuthUser,
  query: ListStudentsQuery
): Promise<{ students: SerializedStudentListItem[] }> {
  const conditions: SQL[] = [];

  if (actor.role === 'mentor') {
    conditions.push(eq(enrollments.mentorId, actor.id));
  }

  if (query.cohortId) {
    conditions.push(eq(enrollments.cohortId, query.cohortId));
  }

  if (query.mentorId) {
    conditions.push(eq(enrollments.mentorId, query.mentorId));
  }

  if (query.status) {
    conditions.push(eq(enrollments.status, query.status));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(
      ilike(studentUsers.name, pattern),
      ilike(studentUsers.nameAr, pattern),
      ilike(studentUsers.email, pattern),
      ilike(studentUsers.phone, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }

  const rows = await db
    .select({
      enrollment: enrollments,
      student: studentUsers,
      cohort: cohorts,
      track: tracks,
      mentor: mentorUsers,
    })
    .from(enrollments)
    .innerJoin(studentUsers, eq(enrollments.studentId, studentUsers.id))
    .innerJoin(cohorts, eq(enrollments.cohortId, cohorts.id))
    .innerJoin(tracks, eq(cohorts.trackId, tracks.id))
    .innerJoin(mentorUsers, eq(enrollments.mentorId, mentorUsers.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(enrollments.createdAt));

  const paidMap = await getPaidBreakdownMap(rows.map((r) => r.enrollment.id));
  const today = todayIsoDate();

  return {
    students: rows.map((row) => {
      const paid = paidMap.get(row.enrollment.id) ?? { grossPaid: 0, totalRefunded: 0 };
      return serializeStudentListItem({
        enrollment: row.enrollment,
        student: row.student,
        cohort: row.cohort,
        track: row.track,
        mentor: row.mentor,
        grossPaid: paid.grossPaid,
        totalRefunded: paid.totalRefunded,
        today,
      });
    }),
  };
}

export async function createStudent(
  input: CreateStudentInput
): Promise<SerializedStudentListItem> {
  const email = normalizeEmail(input.email);
  const passwordHash = await bcrypt.hash(input.initialPassword, 12);
  const avatarInitials = generateAvatarInitials(input.name);
  const today = todayIsoDate();

  try {
    const result = await getTxDb().transaction(async (tx) => {
      const [existingEmail] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existingEmail) {
        throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
      }

      const [cohortRow] = await tx
        .select({
          cohort: cohorts,
          track: tracks,
        })
        .from(cohorts)
        .innerJoin(tracks, eq(cohorts.trackId, tracks.id))
        .where(eq(cohorts.id, input.cohortId))
        .limit(1);

      if (!cohortRow) {
        throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
      }

      const effectiveBasePrice =
        input.basePrice !== undefined ? input.basePrice : cohortRow.cohort.basePrice;
      const hasCustomPrice = effectiveBasePrice !== cohortRow.cohort.basePrice;

      if (input.discountAmount > effectiveBasePrice) {
        throw new AppError(
          400,
          `Discount amount (${input.discountAmount}) cannot exceed base price (${effectiveBasePrice})`,
          'DISCOUNT_EXCEEDS_BASE_PRICE'
        );
      }

      const [mentor] = await tx
        .select()
        .from(users)
        .where(eq(users.id, input.mentorId))
        .limit(1);

      if (!mentor) {
        throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
      }
      if (mentor.role !== 'mentor') {
        throw new AppError(400, 'Selected user is not a mentor', 'INVALID_MENTOR');
      }

      const [student] = await tx
        .insert(users)
        .values({
          name: input.name,
          nameAr: input.nameAr,
          email,
          passwordHash,
          role: 'student',
          phone: input.phone ?? null,
          avatarInitials,
          mustChangePassword: true,
        })
        .returning();

      if (!student) {
        throw new AppError(500, 'Failed to create student account', 'INTERNAL_SERVER_ERROR');
      }

      const [enrollment] = await tx
        .insert(enrollments)
        .values({
          studentId: student.id,
          cohortId: cohortRow.cohort.id,
          mentorId: mentor.id,
          status: 'active',
          basePrice: effectiveBasePrice,
          hasCustomPrice,
          discountAmount: input.discountAmount,
          discountReason: input.discountReason ?? null,
          nextDueDate: input.nextDueDate ?? null,
        })
        .returning();

      if (!enrollment) {
        throw new AppError(500, 'Failed to create enrollment', 'INTERNAL_SERVER_ERROR');
      }

      let initialPaid = 0;
      if (input.initialPaymentAmount && input.initialPaymentAmount > 0) {
        await tx.insert(payments).values({
          enrollmentId: enrollment.id,
          studentId: student.id,
          cohortId: cohortRow.cohort.id,
          amount: input.initialPaymentAmount,
          type: 'payment',
          date: today,
          method: input.initialPaymentMethod ?? 'cash',
          receiptUrl: input.initialPaymentReceiptUrl ?? null,
          receiptName: input.initialPaymentReceiptName ?? null,
          note: input.initialPaymentNote ?? 'Initial payment',
        });
        initialPaid = input.initialPaymentAmount;
      }

      return {
        enrollment,
        student,
        cohort: cohortRow.cohort,
        track: cohortRow.track,
        mentor,
        grossPaid: initialPaid,
        totalRefunded: 0,
      };
    });

    return serializeStudentListItem({
      ...result,
      today,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isPgErrorCode(error, '23505')) {
      throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

export async function getStudentProfile(actor: AuthUser, enrollmentId: string) {
  const row = await fetchJoinedEnrollment(enrollmentId);
  if (!row) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  if (actor.role === 'mentor' && row.enrollment.mentorId !== actor.id) {
    throw new AppError(
      403,
      'Access denied. You can only view profiles of students assigned to you',
      'FORBIDDEN'
    );
  }

  const [paymentRows, cohortSessions, assignedTasks] = await Promise.all([
    db
      .select()
      .from(payments)
      .where(eq(payments.enrollmentId, enrollmentId))
      .orderBy(desc(payments.date), desc(payments.createdAt)),
    db
      .select()
      .from(sessions)
      .where(eq(sessions.cohortId, row.cohort.id))
      .orderBy(desc(sessions.date), desc(sessions.createdAt)),
    db
      .select({ task: tasks })
      .from(taskAssignees)
      .innerJoin(tasks, eq(taskAssignees.taskId, tasks.id))
      .where(
        and(
          eq(taskAssignees.studentId, row.student.id),
          eq(tasks.cohortId, row.cohort.id)
        )
      )
      .orderBy(desc(tasks.createdAt)),
  ]);

  const sessionIds = cohortSessions.map((s) => s.id);
  const attendanceRows =
    sessionIds.length > 0
      ? await db
          .select()
          .from(sessionAttendance)
          .where(
            and(
              eq(sessionAttendance.studentId, row.student.id),
              inArray(sessionAttendance.sessionId, sessionIds)
            )
          )
      : [];

  const attendanceBySessionId = new Map(
    attendanceRows.map((a) => [a.sessionId, a])
  );

  let present = 0;
  let late = 0;
  let excused = 0;
  let absent = 0;

  const serializedSessions = cohortSessions.map((session) => {
    const record = attendanceBySessionId.get(session.id);
    if (record) {
      if (record.status === 'present') present += 1;
      else if (record.status === 'late') late += 1;
      else if (record.status === 'excused') excused += 1;
      else if (record.status === 'absent') absent += 1;
    }

    return {
      id: session.id,
      cohortId: session.cohortId,
      title: session.title,
      titleAr: session.titleAr,
      date: session.date,
      recordingUrl: session.recordingUrl ?? null,
      materialsUrl: session.materialsUrl ?? null,
      attendanceStatus: record?.status ?? null,
      feedback: record?.feedback ?? null,
      rating: record?.rating ?? null,
    };
  });

  const recordedCount = present + late + excused + absent;
  const attendanceRate =
    recordedCount > 0 ? Math.round(((present + late) / recordedCount) * 100) : 0;

  let grossPaid = 0;
  let totalRefunded = 0;
  for (const p of paymentRows) {
    if (p.type === 'refund') totalRefunded += p.amount;
    else grossPaid += p.amount;
  }

  return {
    student: serializeUser(row.student),
    enrollment: serializeEnrollment(row.enrollment),
    cohort: serializeCohort(row.cohort),
    track: serializeTrack(row.track),
    mentor: serializeUser(row.mentor),
    financeSummary: calculateFinanceSummary({
      basePrice: row.enrollment.basePrice,
      discountAmount: row.enrollment.discountAmount,
      discountReason: row.enrollment.discountReason,
      status: row.enrollment.status,
      nextDueDate: row.enrollment.nextDueDate,
      grossPaid,
      totalRefunded,
    }),
    payments: await serializePaymentsWithUrls(paymentRows),
    attendanceSummary: {
      rate: attendanceRate,
      totalSessions: cohortSessions.length,
      present,
      late,
      excused,
      absent,
    },
    sessions: serializedSessions,
    tasks: assignedTasks.map(({ task }) => ({
      id: task.id,
      code: task.code,
      cohortId: task.cohortId,
      title: task.title,
      description: task.description ?? null,
      status: task.status,
      priority: task.priority,
      labels: task.labels,
      dueDate: task.dueDate ?? null,
      submissionUrl: task.submissionUrl ?? null,
      needsChanges: task.needsChanges,
      createdAt: task.createdAt.toISOString(),
    })),
  };
}

export async function updateStudent(
  enrollmentId: string,
  input: UpdateStudentInput
): Promise<SerializedStudentListItem> {
  const existing = await fetchJoinedEnrollment(enrollmentId);
  if (!existing) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const now = new Date();
  const userUpdates: Partial<typeof users.$inferInsert> = {};
  if (input.name !== undefined) {
    userUpdates.name = input.name;
    userUpdates.avatarInitials = generateAvatarInitials(input.name);
  }
  if (input.nameAr !== undefined) userUpdates.nameAr = input.nameAr;
  if (input.phone !== undefined) userUpdates.phone = input.phone;

  if (input.email !== undefined) {
    const email = normalizeEmail(input.email);
    if (email !== existing.student.email) {
      const [conflict] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, email), ne(users.id, existing.student.id)))
        .limit(1);

      if (conflict) {
        throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
      }
      userUpdates.email = email;
    }
  }

  const enrollmentUpdates: Partial<typeof enrollments.$inferInsert> = {};
  if (input.mentorId !== undefined) {
    const [mentor] = await db
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(eq(users.id, input.mentorId))
      .limit(1);

    if (!mentor) {
      throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
    }
    if (mentor.role !== 'mentor') {
      throw new AppError(400, 'Selected user is not a mentor', 'INVALID_MENTOR');
    }
    enrollmentUpdates.mentorId = input.mentorId;
  }
  if (input.status !== undefined) enrollmentUpdates.status = input.status;
  if (input.nextDueDate !== undefined) enrollmentUpdates.nextDueDate = input.nextDueDate;

  const hasUserUpdates = Object.keys(userUpdates).length > 0;
  const hasEnrollmentUpdates = Object.keys(enrollmentUpdates).length > 0;

  try {
    if (hasUserUpdates && hasEnrollmentUpdates) {
      await getTxDb().transaction(async (tx) => {
        await tx
          .update(users)
          .set({ ...userUpdates, updatedAt: now })
          .where(eq(users.id, existing.student.id));
        await tx
          .update(enrollments)
          .set({ ...enrollmentUpdates, updatedAt: now })
          .where(eq(enrollments.id, enrollmentId));
      });
    } else if (hasUserUpdates) {
      await db
        .update(users)
        .set({ ...userUpdates, updatedAt: now })
        .where(eq(users.id, existing.student.id));
    } else if (hasEnrollmentUpdates) {
      await db
        .update(enrollments)
        .set({ ...enrollmentUpdates, updatedAt: now })
        .where(eq(enrollments.id, enrollmentId));
    }
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      throw new AppError(409, 'Email address is already in use', 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }

  const updated = await fetchJoinedEnrollment(enrollmentId);
  if (!updated) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const paidMap = await getPaidBreakdownMap([enrollmentId]);
  const paid = paidMap.get(enrollmentId) ?? { grossPaid: 0, totalRefunded: 0 };

  return serializeStudentListItem({
    enrollment: updated.enrollment,
    student: updated.student,
    cohort: updated.cohort,
    track: updated.track,
    mentor: updated.mentor,
    grossPaid: paid.grossPaid,
    totalRefunded: paid.totalRefunded,
  });
}

export async function deleteStudentEnrollment(enrollmentId: string) {
  const [deleted] = await db
    .delete(enrollments)
    .where(eq(enrollments.id, enrollmentId))
    .returning({ id: enrollments.id });

  if (!deleted) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  return { message: 'Enrollment deleted successfully', id: deleted.id };
}
