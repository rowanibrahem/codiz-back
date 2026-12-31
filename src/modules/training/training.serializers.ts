import {
  cohorts,
  enrollments,
  payments,
  tracks,
  users,
} from '../../db/schema';
import { resolveFileUrl } from '../../services/storage';
import { SerializedUser, serializeUser } from '../auth/auth.serializer';
import { todayIsoDate } from './training.helpers';

type TrackRow = typeof tracks.$inferSelect;
type CohortRow = typeof cohorts.$inferSelect;
type EnrollmentRow = typeof enrollments.$inferSelect;
type PaymentRow = typeof payments.$inferSelect;
type UserRow = typeof users.$inferSelect;

export type CohortStatus = CohortRow['status'];
export type StudentStatus = EnrollmentRow['status'];
export type PaymentType = PaymentRow['type'];
export type PaymentMethod = PaymentRow['method'];
export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export interface SerializedTrack {
  id: string;
  name: string;
  nameAr: string;
  code: string;
}

export interface SerializedCohort {
  id: string;
  trackId: string;
  name: string;
  nameAr: string;
  mentorId: string;
  basePrice: number;
  startDate: string;
  endDate: string;
  status: CohortStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedCohortWithStats extends SerializedCohort {
  track: SerializedTrack;
  mentor: SerializedUser;
  studentsCount: number;
  totalNet: number;
  totalCollected: number;
  collectionPercent: number;
}

export interface SerializedMentor extends SerializedUser {
  cohortsCount: number;
  studentsCount: number;
}

export interface FinanceSummary {
  basePrice: number;
  discountAmount: number;
  discountReason: string | null;
  netPrice: number;
  grossPaid: number;
  totalRefunded: number;
  totalPaid: number;
  remaining: number;
  percentPaid: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
}

export interface SerializedEnrollment {
  id: string;
  studentId: string;
  cohortId: string;
  mentorId: string;
  status: StudentStatus;
  basePrice: number;
  hasCustomPrice: boolean;
  discountAmount: number;
  discountReason: string | null;
  nextDueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedPayment {
  id: string;
  enrollmentId: string;
  studentId: string;
  cohortId: string;
  amount: number;
  type: PaymentType;
  date: string;
  method: PaymentMethod;
  receiptUrl: string | null;
  receiptName: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedStudentListItem {
  enrollmentId: string;
  student: SerializedUser;
  cohort: SerializedCohort;
  track: SerializedTrack;
  mentor: SerializedUser;
  status: StudentStatus;
  nextDueDate: string | null;
  financeSummary: FinanceSummary;
  createdAt: string;
  updatedAt: string;
}

export function serializeTrack(track: TrackRow): SerializedTrack {
  return {
    id: track.id,
    name: track.name,
    nameAr: track.nameAr,
    code: track.code,
  };
}

export function serializeCohort(cohort: CohortRow): SerializedCohort {
  return {
    id: cohort.id,
    trackId: cohort.trackId,
    name: cohort.name,
    nameAr: cohort.nameAr,
    mentorId: cohort.mentorId,
    basePrice: cohort.basePrice,
    startDate: cohort.startDate,
    endDate: cohort.endDate,
    status: cohort.status,
    createdAt: cohort.createdAt.toISOString(),
    updatedAt: cohort.updatedAt.toISOString(),
  };
}

export function serializeCohortWithStats(input: {
  cohort: CohortRow;
  track: TrackRow;
  mentor: UserRow;
  studentsCount: number;
  totalNet: number;
  totalCollected: number;
}): SerializedCohortWithStats {
  const collectionPercent =
    input.totalNet > 0
      ? Math.min(100, Math.round((input.totalCollected / input.totalNet) * 100))
      : 0;

  return {
    ...serializeCohort(input.cohort),
    track: serializeTrack(input.track),
    mentor: serializeUser(input.mentor),
    studentsCount: input.studentsCount,
    totalNet: input.totalNet,
    totalCollected: input.totalCollected,
    collectionPercent,
  };
}

export function serializeMentor(
  mentor: UserRow,
  counts: { cohortsCount: number; studentsCount: number }
): SerializedMentor {
  return {
    ...serializeUser(mentor),
    cohortsCount: counts.cohortsCount,
    studentsCount: counts.studentsCount,
  };
}

/**
 * Unified student financial position formulas:
 * - netPrice = Math.max(0, basePrice - discountAmount)
 * - grossPaid = sum(payments.amount where type = 'payment')
 * - totalRefunded = sum(payments.amount where type = 'refund')
 * - totalPaid = Math.max(0, grossPaid - totalRefunded)
 * - remaining = status === 'dropped' ? 0 : Math.max(0, netPrice - totalPaid)
 * - percentPaid = netPrice > 0 ? Math.min(100, Math.round((totalPaid / netPrice) * 100)) : 100
 * - paymentStatus = remaining === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid'
 * - isOverdue = status === 'active' && remaining > 0 && nextDueDate != null && nextDueDate < today
 */
export function calculateFinanceSummary(input: {
  basePrice: number;
  discountAmount: number;
  discountReason: string | null;
  status: StudentStatus;
  nextDueDate: string | null;
  grossPaid: number;
  totalRefunded?: number;
  today?: string;
}): FinanceSummary {
  const today = input.today ?? todayIsoDate();
  const netPrice = Math.max(0, input.basePrice - input.discountAmount);
  const grossPaid = input.grossPaid;
  const totalRefunded = input.totalRefunded ?? 0;
  const totalPaid = Math.max(0, grossPaid - totalRefunded);
  const remaining =
    input.status === 'dropped' ? 0 : Math.max(0, netPrice - totalPaid);
  const percentPaid =
    netPrice > 0 ? Math.min(100, Math.round((totalPaid / netPrice) * 100)) : 100;
  const paymentStatus: PaymentStatus =
    remaining === 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid';
  const isOverdue =
    input.status === 'active' &&
    remaining > 0 &&
    input.nextDueDate != null &&
    input.nextDueDate < today;

  return {
    basePrice: input.basePrice,
    discountAmount: input.discountAmount,
    discountReason: input.discountReason ?? null,
    netPrice,
    grossPaid,
    totalRefunded,
    totalPaid,
    remaining,
    percentPaid,
    paymentStatus,
    isOverdue,
  };
}

export function serializeEnrollment(enrollment: EnrollmentRow): SerializedEnrollment {
  return {
    id: enrollment.id,
    studentId: enrollment.studentId,
    cohortId: enrollment.cohortId,
    mentorId: enrollment.mentorId,
    status: enrollment.status,
    basePrice: enrollment.basePrice,
    hasCustomPrice: enrollment.hasCustomPrice,
    discountAmount: enrollment.discountAmount,
    discountReason: enrollment.discountReason ?? null,
    nextDueDate: enrollment.nextDueDate ?? null,
    createdAt: enrollment.createdAt.toISOString(),
    updatedAt: enrollment.updatedAt.toISOString(),
  };
}

export function serializePayment(payment: PaymentRow): SerializedPayment {
  return {
    id: payment.id,
    enrollmentId: payment.enrollmentId,
    studentId: payment.studentId,
    cohortId: payment.cohortId,
    amount: payment.amount,
    type: payment.type,
    date: payment.date,
    method: payment.method,
    receiptUrl: payment.receiptUrl ?? null,
    receiptName: payment.receiptName ?? null,
    note: payment.note ?? null,
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
  };
}

export async function serializePaymentWithUrl(payment: PaymentRow): Promise<SerializedPayment> {
  const base = serializePayment(payment);
  return {
    ...base,
    receiptUrl: await resolveFileUrl(base.receiptUrl),
  };
}

export async function serializePaymentsWithUrls(
  rows: PaymentRow[]
): Promise<SerializedPayment[]> {
  return Promise.all(rows.map(serializePaymentWithUrl));
}

export function serializeStudentListItem(input: {
  enrollment: EnrollmentRow;
  student: UserRow;
  cohort: CohortRow;
  track: TrackRow;
  mentor: UserRow;
  grossPaid: number;
  totalRefunded?: number;
  today?: string;
}): SerializedStudentListItem {
  return {
    enrollmentId: input.enrollment.id,
    student: serializeUser(input.student),
    cohort: serializeCohort(input.cohort),
    track: serializeTrack(input.track),
    mentor: serializeUser(input.mentor),
    status: input.enrollment.status,
    nextDueDate: input.enrollment.nextDueDate ?? null,
    financeSummary: calculateFinanceSummary({
      basePrice: input.enrollment.basePrice,
      discountAmount: input.enrollment.discountAmount,
      discountReason: input.enrollment.discountReason,
      status: input.enrollment.status,
      nextDueDate: input.enrollment.nextDueDate,
      grossPaid: input.grossPaid,
      totalRefunded: input.totalRefunded ?? 0,
      today: input.today,
    }),
    createdAt: input.enrollment.createdAt.toISOString(),
    updatedAt: input.enrollment.updatedAt.toISOString(),
  };
}
