import { cohorts, sessionAttendance, sessions, users } from '../../db/schema';

type SessionRow = typeof sessions.$inferSelect;
type CohortRow = typeof cohorts.$inferSelect;
type AttendanceRow = typeof sessionAttendance.$inferSelect;
type UserRow = typeof users.$inferSelect;

export type AttendanceStatus = AttendanceRow['status'];

export interface SessionCohortSummary {
  id: string;
  name: string;
  nameAr: string;
}

export interface SessionMentorSummary {
  id: string;
  name: string;
  nameAr: string;
}

export interface SerializedSessionListItem {
  id: string;
  cohortId: string;
  cohort: SessionCohortSummary;
  title: string;
  titleAr: string;
  date: string;
  recordingUrl: string | null;
  materialsUrl: string | null;
  attendanceCount: number;
  presentOrLateCount: number;
  isLogged: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SessionsOverviewSummary {
  total: number;
  logged: number;
  upcoming: number;
  avgRate: number;
}

export interface SerializedAttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  feedback: string | null;
  rating: number | null;
}

export interface SessionRosterStudent {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  avatarInitials: string;
}

export interface SessionRosterAttendance {
  status: AttendanceStatus;
  feedback: string | null;
  rating: number | null;
}

export interface SessionRosterItem {
  student: SessionRosterStudent;
  attendance: SessionRosterAttendance | null;
}

export interface StudentSessionItem {
  id: string;
  title: string;
  titleAr: string;
  date: string;
  recordingUrl: string | null;
  materialsUrl: string | null;
  myAttendance: SessionRosterAttendance | null;
}

export interface StudentSessionsSummary {
  rate: number;
  present: number;
  late: number;
  excused: number;
  absent: number;
  logged: number;
}

export type JoinSessionReason = 'NOT_SESSION_DAY' | 'ALREADY_RECORDED' | null;

export interface JoinSessionResponse {
  joinUrl: string;
  attendanceMarked: boolean;
  reason: JoinSessionReason;
  attendance: SessionRosterAttendance | null;
}

export function serializeSessionCohort(cohort: CohortRow): SessionCohortSummary {
  return {
    id: cohort.id,
    name: cohort.name,
    nameAr: cohort.nameAr,
  };
}

export function serializeSessionMentor(mentor: UserRow): SessionMentorSummary {
  return {
    id: mentor.id,
    name: mentor.name,
    nameAr: mentor.nameAr,
  };
}

export function serializeSessionListItem(input: {
  session: SessionRow;
  cohort: CohortRow;
  attendanceCount: number;
  presentOrLateCount: number;
}): SerializedSessionListItem {
  return {
    id: input.session.id,
    cohortId: input.session.cohortId,
    cohort: serializeSessionCohort(input.cohort),
    title: input.session.title,
    titleAr: input.session.titleAr,
    date: input.session.date,
    recordingUrl: input.session.recordingUrl ?? null,
    materialsUrl: input.session.materialsUrl ?? null,
    attendanceCount: input.attendanceCount,
    presentOrLateCount: input.presentOrLateCount,
    isLogged: input.attendanceCount > 0,
    createdAt: input.session.createdAt.toISOString(),
    updatedAt: input.session.updatedAt.toISOString(),
  };
}

export function serializeAttendanceRecord(
  record: AttendanceRow
): SerializedAttendanceRecord {
  return {
    id: record.id,
    sessionId: record.sessionId,
    studentId: record.studentId,
    status: record.status,
    feedback: record.feedback ?? null,
    rating: record.rating ?? null,
  };
}

export function serializeRosterStudent(student: UserRow): SessionRosterStudent {
  return {
    id: student.id,
    name: student.name,
    nameAr: student.nameAr,
    email: student.email,
    avatarInitials: student.avatarInitials,
  };
}

export function serializeRosterAttendance(
  record: AttendanceRow | undefined
): SessionRosterAttendance | null {
  if (!record) return null;
  return {
    status: record.status,
    feedback: record.feedback ?? null,
    rating: record.rating ?? null,
  };
}
