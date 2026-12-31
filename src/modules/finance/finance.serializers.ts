import {
  cohorts,
  enrollments,
  financeExpenses,
  mentorPayouts,
  payments,
  tracks,
  users,
} from '../../db/schema';
import { SerializedUser, serializeUser } from '../auth/auth.serializer';
import {
  calculateFinanceSummary,
  PaymentStatus,
  SerializedCohort,
  SerializedPayment,
  SerializedTrack,
  serializeCohort,
  serializePayment,
  serializeTrack,
  StudentStatus,
} from '../training/training.serializers';

type EnrollmentRow = typeof enrollments.$inferSelect;
type UserRow = typeof users.$inferSelect;
type CohortRow = typeof cohorts.$inferSelect;
type TrackRow = typeof tracks.$inferSelect;
type PaymentRow = typeof payments.$inferSelect;
type MentorPayoutRow = typeof mentorPayouts.$inferSelect;
type FinanceExpenseRow = typeof financeExpenses.$inferSelect;

export type PayoutType = MentorPayoutRow['type'];

/** Round monetary values to 2 decimal places to avoid floating-point artifacts. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface FinanceKpiSummary {
  netExpected: number;
  totalCollected: number;
  totalRefunded: number;
  totalRemaining: number;
  totalDiscounts: number;
  collectionRate: number;
  overdueCount: number;
}

export interface SerializedFinanceEnrollment {
  id: string;
  status: StudentStatus;
  student: SerializedUser;
  cohort: SerializedCohort;
  track: SerializedTrack;
  mentor: SerializedUser;
  basePrice: number;
  hasCustomPrice: boolean;
  discountAmount: number;
  discountReason: string | null;
  nextDueDate: string | null;
  netPrice: number;
  grossPaid: number;
  totalRefunded: number;
  totalPaid: number;
  remaining: number;
  percentPaid: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
  paymentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedFinanceEnrollmentDetail extends SerializedFinanceEnrollment {
  payments: SerializedPayment[];
}

export interface SerializedStudentBilling {
  enrollmentId: string;
  status: StudentStatus;
  cohort: SerializedCohort;
  track: SerializedTrack;
  mentor: SerializedUser;
  basePrice: number;
  hasCustomPrice: boolean;
  discountAmount: number;
  discountReason: string | null;
  nextDueDate: string | null;
  netPrice: number;
  grossPaid: number;
  totalRefunded: number;
  totalPaid: number;
  remaining: number;
  percentPaid: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
  payments: SerializedPayment[];
}

export interface SerializedMentorEarnings {
  mentorShare: number;
  totalStudentsCollected: number;
  sharePercentage: number;
  studentsCount: number;
}

export interface SerializedMentorPayout {
  id: string;
  mentorId: string;
  cohortId: string;
  mentor: SerializedUser;
  cohort: SerializedCohort;
  type: PayoutType;
  agreedAmount: number;
  paidAmount: number;
  remainingAmount: number;
  lastPaidDate: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MentorPayoutsSummary {
  studentCollected: number;
  totalMentorPaid: number;
  totalMentorRemaining: number;
  netProfit: number;
}

export interface SerializedFinanceExpense {
  id: string;
  description: string;
  amount: number;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyAccountsSummary {
  grossCollected: number;
  totalRefunded: number;
  collected: number;
  mentorShare: number;
  expenses: number;
  cashAfterExpenses: number;
  netProfit: number;
}

export function sumPaymentsBreakdown(rows: Array<{ type: PaymentRow['type']; amount: number }>): {
  grossPaid: number;
  totalRefunded: number;
} {
  let grossPaid = 0;
  let totalRefunded = 0;
  for (const p of rows) {
    if (p.type === 'refund') {
      totalRefunded += p.amount;
    } else {
      grossPaid += p.amount;
    }
  }
  return {
    grossPaid: roundMoney(grossPaid),
    totalRefunded: roundMoney(totalRefunded),
  };
}

export function serializeFinanceEnrollment(input: {
  enrollment: EnrollmentRow;
  student: UserRow;
  cohort: CohortRow;
  track: TrackRow;
  mentor: UserRow;
  grossPaid: number;
  totalRefunded: number;
  paymentsCount: number;
  today?: string;
}): SerializedFinanceEnrollment {
  const summary = calculateFinanceSummary({
    basePrice: input.enrollment.basePrice,
    discountAmount: input.enrollment.discountAmount,
    discountReason: input.enrollment.discountReason,
    status: input.enrollment.status,
    nextDueDate: input.enrollment.nextDueDate,
    grossPaid: roundMoney(input.grossPaid),
    totalRefunded: roundMoney(input.totalRefunded),
    today: input.today,
  });

  return {
    id: input.enrollment.id,
    status: input.enrollment.status,
    student: serializeUser(input.student),
    cohort: serializeCohort(input.cohort),
    track: serializeTrack(input.track),
    mentor: serializeUser(input.mentor),
    basePrice: summary.basePrice,
    hasCustomPrice: input.enrollment.hasCustomPrice,
    discountAmount: summary.discountAmount,
    discountReason: summary.discountReason,
    nextDueDate: input.enrollment.nextDueDate ?? null,
    netPrice: roundMoney(summary.netPrice),
    grossPaid: roundMoney(summary.grossPaid),
    totalRefunded: roundMoney(summary.totalRefunded),
    totalPaid: roundMoney(summary.totalPaid),
    remaining: roundMoney(summary.remaining),
    percentPaid: summary.percentPaid,
    paymentStatus: summary.paymentStatus,
    isOverdue: summary.isOverdue,
    paymentsCount: input.paymentsCount,
    createdAt: input.enrollment.createdAt.toISOString(),
    updatedAt: input.enrollment.updatedAt.toISOString(),
  };
}

export function serializeFinanceEnrollmentDetail(input: {
  enrollment: EnrollmentRow;
  student: UserRow;
  cohort: CohortRow;
  track: TrackRow;
  mentor: UserRow;
  payments: PaymentRow[];
  today?: string;
}): SerializedFinanceEnrollmentDetail {
  const { grossPaid, totalRefunded } = sumPaymentsBreakdown(input.payments);
  const base = serializeFinanceEnrollment({
    enrollment: input.enrollment,
    student: input.student,
    cohort: input.cohort,
    track: input.track,
    mentor: input.mentor,
    grossPaid,
    totalRefunded,
    paymentsCount: input.payments.length,
    today: input.today,
  });

  return {
    ...base,
    payments: input.payments.map(serializePayment),
  };
}

export function serializeStudentBilling(input: {
  enrollment: EnrollmentRow;
  cohort: CohortRow;
  track: TrackRow;
  mentor: UserRow;
  payments: PaymentRow[];
  today?: string;
}): SerializedStudentBilling {
  const { grossPaid, totalRefunded } = sumPaymentsBreakdown(input.payments);
  const summary = calculateFinanceSummary({
    basePrice: input.enrollment.basePrice,
    discountAmount: input.enrollment.discountAmount,
    discountReason: input.enrollment.discountReason,
    status: input.enrollment.status,
    nextDueDate: input.enrollment.nextDueDate,
    grossPaid,
    totalRefunded,
    today: input.today,
  });

  return {
    enrollmentId: input.enrollment.id,
    status: input.enrollment.status,
    cohort: serializeCohort(input.cohort),
    track: serializeTrack(input.track),
    mentor: serializeUser(input.mentor),
    basePrice: summary.basePrice,
    hasCustomPrice: input.enrollment.hasCustomPrice,
    discountAmount: summary.discountAmount,
    discountReason: summary.discountReason,
    nextDueDate: input.enrollment.nextDueDate ?? null,
    netPrice: roundMoney(summary.netPrice),
    grossPaid: roundMoney(summary.grossPaid),
    totalRefunded: roundMoney(summary.totalRefunded),
    totalPaid: roundMoney(summary.totalPaid),
    remaining: roundMoney(summary.remaining),
    percentPaid: summary.percentPaid,
    paymentStatus: summary.paymentStatus,
    isOverdue: summary.isOverdue,
    payments: input.payments.map(serializePayment),
  };
}

export function serializeMentorPayout(input: {
  payout: MentorPayoutRow;
  mentor: UserRow;
  cohort: CohortRow;
}): SerializedMentorPayout {
  const agreedAmount = roundMoney(input.payout.agreedAmount);
  const paidAmount = roundMoney(input.payout.paidAmount);
  const remainingAmount = roundMoney(Math.max(0, agreedAmount - paidAmount));

  return {
    id: input.payout.id,
    mentorId: input.payout.mentorId,
    cohortId: input.payout.cohortId,
    mentor: serializeUser(input.mentor),
    cohort: serializeCohort(input.cohort),
    type: input.payout.type,
    agreedAmount,
    paidAmount,
    remainingAmount,
    lastPaidDate: input.payout.lastPaidDate ?? null,
    note: input.payout.note ?? null,
    createdAt: input.payout.createdAt.toISOString(),
    updatedAt: input.payout.updatedAt.toISOString(),
  };
}

export function serializeFinanceExpense(expense: FinanceExpenseRow): SerializedFinanceExpense {
  return {
    id: expense.id,
    description: expense.description,
    amount: roundMoney(expense.amount),
    date: expense.date,
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  };
}
