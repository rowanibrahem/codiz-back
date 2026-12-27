import { and, asc, desc, eq, ilike, inArray, ne, or, sql, SQL } from 'drizzle-orm';
import {
  cohorts,
  db,
  enrollments,
  getTxDb,
  sessionAttendance,
  sessions,
  users,
} from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { AuthUser } from '../../types/auth';
import { todayIsoDate } from '../training/training.helpers';
import {
  CreateSessionInput,
  ListSessionsQuery,
  UpdateSessionInput,
  UpsertAttendanceInput,
} from './sessions.schemas';
import {
  JoinSessionResponse,
  SerializedAttendanceRecord,
  SerializedSessionListItem,
  SessionCohortSummary,
  SessionMentorSummary,
  SessionRosterItem,
  SessionsOverviewSummary,
  StudentSessionItem,
  StudentSessionsSummary,
  serializeAttendanceRecord,
  serializeRosterAttendance,
  serializeRosterStudent,
  serializeSessionCohort,
  serializeSessionListItem,
  serializeSessionMentor,
} from './sessions.serializers';

interface AttendanceAgg {
  attendanceCount: number;
  presentOrLateCount: number;
}

async function getSessionAttendanceAggMap(
  sessionIds: string[]
): Promise<Map<string, AttendanceAgg>> {
  const map = new Map<string, AttendanceAgg>();
  if (sessionIds.length === 0) return map;

  const rows = await db
    .select({
      sessionId: sessionAttendance.sessionId,
      attendanceCount: sql<number>`count(*)::int`,
      presentOrLateCount: sql<number>`count(*) filter (where ${sessionAttendance.status} in ('present', 'late'))::int`,
    })
    .from(sessionAttendance)
    .where(inArray(sessionAttendance.sessionId, sessionIds))
    .groupBy(sessionAttendance.sessionId);

  for (const row of rows) {
    map.set(row.sessionId, {
      attendanceCount: Number(row.attendanceCount) || 0,
      presentOrLateCount: Number(row.presentOrLateCount) || 0,
    });
  }

  return map;
}

async function fetchSessionWithCohort(sessionId: string) {
  const [row] = await db
    .select({
      session: sessions,
      cohort: cohorts,
    })
    .from(sessions)
    .innerJoin(cohorts, eq(sessions.cohortId, cohorts.id))
    .where(eq(sessions.id, sessionId))
    .limit(1);

  return row;
}

function assertMentorCohortAccess(actor: AuthUser, cohortMentorId: string): void {
  if (actor.role === 'mentor' && cohortMentorId !== actor.id) {
    throw new AppError(
      403,
      'Access denied. You can only manage sessions for your assigned cohorts',
      'FORBIDDEN'
    );
  }
}

export async function listSessions(
  actor: AuthUser,
  query: ListSessionsQuery
): Promise<{
  summary: SessionsOverviewSummary;
  sessions: SerializedSessionListItem[];
}> {
  const conditions: SQL[] = [];

  if (actor.role === 'mentor') {
    conditions.push(eq(cohorts.mentorId, actor.id));
  }

  if (query.cohortId) {
    conditions.push(eq(sessions.cohortId, query.cohortId));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(ilike(sessions.title, pattern), ilike(sessions.titleAr, pattern));
    if (searchCond) conditions.push(searchCond);
  }

  const rows = await db
    .select({
      session: sessions,
      cohort: cohorts,
    })
    .from(sessions)
    .innerJoin(cohorts, eq(sessions.cohortId, cohorts.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(sessions.date), desc(sessions.createdAt));

  const aggMap = await getSessionAttendanceAggMap(rows.map((r) => r.session.id));
  const today = todayIsoDate();

  let logged = 0;
  let upcoming = 0;
  let totalLoggedRecords = 0;
  let totalPresentOrLate = 0;

  const serialized = rows.map((row) => {
    const agg = aggMap.get(row.session.id) ?? {
      attendanceCount: 0,
      presentOrLateCount: 0,
    };

    if (agg.attendanceCount > 0) {
      logged += 1;
      totalLoggedRecords += agg.attendanceCount;
      totalPresentOrLate += agg.presentOrLateCount;
    } else if (row.session.date >= today) {
      upcoming += 1;
    }

    return serializeSessionListItem({
      session: row.session,
      cohort: row.cohort,
      attendanceCount: agg.attendanceCount,
      presentOrLateCount: agg.presentOrLateCount,
    });
  });

  const avgRate =
    totalLoggedRecords > 0
      ? Math.round((totalPresentOrLate / totalLoggedRecords) * 100)
      : 0;

  return {
    summary: {
      total: serialized.length,
      logged,
      upcoming,
      avgRate,
    },
    sessions: serialized,
  };
}

export async function getStudentMySessions(actor: AuthUser): Promise<{
  cohort: SessionCohortSummary;
  mentor: SessionMentorSummary;
  summary: StudentSessionsSummary;
  sessions: StudentSessionItem[];
}> {
  const [enrollmentRow] = await db
    .select({
      enrollment: enrollments,
      cohort: cohorts,
      mentor: users,
    })
    .from(enrollments)
    .innerJoin(cohorts, eq(enrollments.cohortId, cohorts.id))
    .innerJoin(users, eq(enrollments.mentorId, users.id))
    .where(eq(enrollments.studentId, actor.id))
    .orderBy(desc(enrollments.createdAt))
    .limit(1);

  if (!enrollmentRow) {
    throw new AppError(404, 'No enrollment found for this student', 'ENROLLMENT_NOT_FOUND');
  }

  const cohortSessions = await db
    .select()
    .from(sessions)
    .where(eq(sessions.cohortId, enrollmentRow.cohort.id))
    .orderBy(desc(sessions.date), desc(sessions.createdAt));

  const sessionIds = cohortSessions.map((s) => s.id);
  const myRecords =
    sessionIds.length > 0
      ? await db
          .select()
          .from(sessionAttendance)
          .where(
            and(
              eq(sessionAttendance.studentId, actor.id),
              inArray(sessionAttendance.sessionId, sessionIds)
            )
          )
      : [];

  const recordBySessionId = new Map(myRecords.map((r) => [r.sessionId, r]));

  let present = 0;
  let late = 0;
  let excused = 0;
  let absent = 0;

  const serializedSessions: StudentSessionItem[] = cohortSessions.map((session) => {
    const record = recordBySessionId.get(session.id);
    if (record) {
      if (record.status === 'present') present += 1;
      else if (record.status === 'late') late += 1;
      else if (record.status === 'excused') excused += 1;
      else if (record.status === 'absent') absent += 1;
    }

    return {
      id: session.id,
      title: session.title,
      titleAr: session.titleAr,
      date: session.date,
      recordingUrl: session.recordingUrl ?? null,
      materialsUrl: session.materialsUrl ?? null,
      myAttendance: serializeRosterAttendance(record),
    };
  });

  const logged = present + late + excused + absent;
  const rate = logged > 0 ? Math.round(((present + late) / logged) * 100) : 100;

  return {
    cohort: serializeSessionCohort(enrollmentRow.cohort),
    mentor: serializeSessionMentor(enrollmentRow.mentor),
    summary: {
      rate,
      present,
      late,
      excused,
      absent,
      logged,
    },
    sessions: serializedSessions,
  };
}

export async function getSessionDetail(
  actor: AuthUser,
  sessionId: string
): Promise<{
  session: SerializedSessionListItem;
  roster: SessionRosterItem[];
}> {
  const row = await fetchSessionWithCohort(sessionId);
  if (!row) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const [rosterRows, attendanceRows] = await Promise.all([
    db
      .select({
        student: users,
      })
      .from(enrollments)
      .innerJoin(users, eq(enrollments.studentId, users.id))
      .where(
        and(
          eq(enrollments.cohortId, row.cohort.id),
          ne(enrollments.status, 'dropped')
        )
      )
      .orderBy(asc(users.name)),
    db
      .select()
      .from(sessionAttendance)
      .where(eq(sessionAttendance.sessionId, sessionId)),
  ]);

  const attendanceByStudentId = new Map(
    attendanceRows.map((a) => [a.studentId, a])
  );

  const presentOrLateCount = attendanceRows.filter(
    (a) => a.status === 'present' || a.status === 'late'
  ).length;

  const roster: SessionRosterItem[] = rosterRows.map(({ student }) => ({
    student: serializeRosterStudent(student),
    attendance: serializeRosterAttendance(attendanceByStudentId.get(student.id)),
  }));

  return {
    session: serializeSessionListItem({
      session: row.session,
      cohort: row.cohort,
      attendanceCount: attendanceRows.length,
      presentOrLateCount,
    }),
    roster,
  };
}

export async function createSession(
  actor: AuthUser,
  input: CreateSessionInput
): Promise<{ session: SerializedSessionListItem }> {
  const [cohort] = await db
    .select()
    .from(cohorts)
    .where(eq(cohorts.id, input.cohortId))
    .limit(1);

  if (!cohort) {
    throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, cohort.mentorId);

  const [created] = await db
    .insert(sessions)
    .values({
      cohortId: cohort.id,
      title: input.title,
      titleAr: input.titleAr ?? input.title,
      date: input.date,
      recordingUrl: input.recordingUrl ?? null,
      materialsUrl: input.materialsUrl ?? null,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'Failed to create session', 'INTERNAL_SERVER_ERROR');
  }

  return {
    session: serializeSessionListItem({
      session: created,
      cohort,
      attendanceCount: 0,
      presentOrLateCount: 0,
    }),
  };
}

export async function updateSession(
  actor: AuthUser,
  sessionId: string,
  input: UpdateSessionInput
): Promise<{ session: SerializedSessionListItem }> {
  const row = await fetchSessionWithCohort(sessionId);
  if (!row) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const updates: Partial<typeof sessions.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title;
  if (input.titleAr !== undefined) updates.titleAr = input.titleAr;
  if (input.date !== undefined) updates.date = input.date;
  if (input.recordingUrl !== undefined) updates.recordingUrl = input.recordingUrl;
  if (input.materialsUrl !== undefined) updates.materialsUrl = input.materialsUrl;

  const [updated] = await db
    .update(sessions)
    .set(updates)
    .where(eq(sessions.id, sessionId))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  const aggMap = await getSessionAttendanceAggMap([sessionId]);
  const agg = aggMap.get(sessionId) ?? { attendanceCount: 0, presentOrLateCount: 0 };

  return {
    session: serializeSessionListItem({
      session: updated,
      cohort: row.cohort,
      attendanceCount: agg.attendanceCount,
      presentOrLateCount: agg.presentOrLateCount,
    }),
  };
}

export async function upsertSessionAttendance(
  actor: AuthUser,
  sessionId: string,
  input: UpsertAttendanceInput
): Promise<{
  sessionId: string;
  attendance: SerializedAttendanceRecord[];
  presentOrLateCount: number;
  attendanceCount: number;
}> {
  const row = await fetchSessionWithCohort(sessionId);
  if (!row) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const requestedStudentIds = input.records.map((r) => r.studentId);

  const enrolledRows = await db
    .select({ studentId: enrollments.studentId })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.cohortId, row.cohort.id),
        inArray(enrollments.studentId, requestedStudentIds)
      )
    );

  const enrolledSet = new Set(enrolledRows.map((e) => e.studentId));
  const invalidIds = requestedStudentIds.filter((id) => !enrolledSet.has(id));

  if (invalidIds.length > 0) {
    throw new AppError(
      400,
      'One or more students are not enrolled in this session cohort',
      'STUDENT_NOT_IN_COHORT',
      { invalidStudentIds: invalidIds }
    );
  }

  await getTxDb().transaction(async (tx) => {
    for (const rec of input.records) {
      await tx
        .insert(sessionAttendance)
        .values({
          sessionId,
          studentId: rec.studentId,
          status: rec.status,
          feedback: rec.feedback ?? null,
          rating: rec.rating ?? null,
        })
        .onConflictDoUpdate({
          target: [sessionAttendance.sessionId, sessionAttendance.studentId],
          set: {
            status: rec.status,
            feedback: rec.feedback ?? null,
            rating: rec.rating ?? null,
          },
        });
    }
  });

  const allAttendance = await db
    .select()
    .from(sessionAttendance)
    .where(eq(sessionAttendance.sessionId, sessionId));

  const presentOrLateCount = allAttendance.filter(
    (a) => a.status === 'present' || a.status === 'late'
  ).length;

  return {
    sessionId,
    attendance: allAttendance.map(serializeAttendanceRecord),
    presentOrLateCount,
    attendanceCount: allAttendance.length,
  };
}

export async function joinSession(
  actor: AuthUser,
  sessionId: string
): Promise<JoinSessionResponse> {
  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!session) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  const [enrollment] = await db
    .select({ id: enrollments.id, status: enrollments.status })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.studentId, actor.id),
        eq(enrollments.cohortId, session.cohortId),
        ne(enrollments.status, 'dropped')
      )
    )
    .limit(1);

  if (!enrollment) {
    throw new AppError(
      403,
      'Access denied. You are not actively enrolled in this session cohort',
      'FORBIDDEN'
    );
  }

  const joinUrl = session.recordingUrl?.trim();
  if (!joinUrl) {
    throw new AppError(
      400,
      'Session link is not available yet',
      'SESSION_LINK_NOT_AVAILABLE'
    );
  }

  const today = todayIsoDate();
  if (session.date !== today) {
    const [existing] = await db
      .select()
      .from(sessionAttendance)
      .where(
        and(
          eq(sessionAttendance.sessionId, sessionId),
          eq(sessionAttendance.studentId, actor.id)
        )
      )
      .limit(1);

    return {
      joinUrl,
      attendanceMarked: false,
      reason: 'NOT_SESSION_DAY',
      attendance: serializeRosterAttendance(existing),
    };
  }

  const [inserted] = await db
    .insert(sessionAttendance)
    .values({
      sessionId,
      studentId: actor.id,
      status: 'present',
      feedback: null,
      rating: null,
    })
    .onConflictDoNothing({
      target: [sessionAttendance.sessionId, sessionAttendance.studentId],
    })
    .returning();

  if (inserted) {
    return {
      joinUrl,
      attendanceMarked: true,
      reason: null,
      attendance: serializeRosterAttendance(inserted),
    };
  }

  const [existing] = await db
    .select()
    .from(sessionAttendance)
    .where(
      and(
        eq(sessionAttendance.sessionId, sessionId),
        eq(sessionAttendance.studentId, actor.id)
      )
    )
    .limit(1);

  return {
    joinUrl,
    attendanceMarked: false,
    reason: 'ALREADY_RECORDED',
    attendance: serializeRosterAttendance(existing),
  };
}

export async function deleteSession(actor: AuthUser, sessionId: string) {
  const row = await fetchSessionWithCohort(sessionId);
  if (!row) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  assertMentorCohortAccess(actor, row.cohort.mentorId);

  const [deleted] = await db
    .delete(sessions)
    .where(eq(sessions.id, sessionId))
    .returning({ id: sessions.id });

  if (!deleted) {
    throw new AppError(404, 'Session not found', 'SESSION_NOT_FOUND');
  }

  return {
    message: 'Session deleted successfully',
    id: deleted.id,
  };
}
