import { and, desc, eq, ilike, inArray, or, sql, SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
  cohorts,
  db,
  enrollments,
  financeExpenses,
  getTxDb,
  mentorPayouts,
  payments,
  tracks,
  users,
} from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { uploadFile } from '../../services/storage';
import { AuthUser } from '../../types/auth';
import { todayIsoDate } from '../training/training.helpers';
import {
  calculateFinanceSummary,
  FinanceSummary,
  serializeEnrollment,
  serializePaymentsWithUrls,
  serializePaymentWithUrl,
} from '../training/training.serializers';
import {
  CreateExpenseInput,
  CreateMentorPayoutInput,
  CreatePaymentInput,
  CreateRefundInput,
  ListFinanceEnrollmentsQuery,
  PayMentorPayoutInput,
  UpdateDiscountInput,
  UpdateDueDateInput,
  UpdatePaymentInput,
} from './finance.schemas';
import {
  CompanyAccountsSummary,
  FinanceKpiSummary,
  MentorPayoutsSummary,
  roundMoney,
  SerializedFinanceEnrollment,
  SerializedFinanceEnrollmentDetail,
  SerializedFinanceExpense,
  SerializedMentorEarnings,
  SerializedMentorPayout,
  SerializedStudentBilling,
  serializeFinanceEnrollment,
  serializeFinanceEnrollmentDetail,
  serializeFinanceExpense,
  serializeMentorPayout,
  serializeStudentBilling,
} from './finance.serializers';

const studentUsers = alias(users, 'finance_student_user');
const mentorUsers = alias(users, 'finance_mentor_user');

interface PaymentAgg {
  grossPaid: number;
  totalRefunded: number;
  totalPaid: number;
  count: number;
}

const grossPaidSumSql = sql<number>`coalesce(sum(case when ${payments.type} = 'payment' then ${payments.amount} else 0 end), 0)::double precision`;
const totalRefundedSumSql = sql<number>`coalesce(sum(case when ${payments.type} = 'refund' then ${payments.amount} else 0 end), 0)::double precision`;

async function getPaymentAggMap(enrollmentIds: string[]): Promise<Map<string, PaymentAgg>> {
  const map = new Map<string, PaymentAgg>();
  if (enrollmentIds.length === 0) return map;

  const rows = await db
    .select({
      enrollmentId: payments.enrollmentId,
      grossPaid: grossPaidSumSql,
      totalRefunded: totalRefundedSumSql,
      count: sql<number>`count(*)::int`,
    })
    .from(payments)
    .where(inArray(payments.enrollmentId, enrollmentIds))
    .groupBy(payments.enrollmentId);

  for (const row of rows) {
    const grossPaid = roundMoney(Number(row.grossPaid) || 0);
    const totalRefunded = roundMoney(Number(row.totalRefunded) || 0);
    map.set(row.enrollmentId, {
      grossPaid,
      totalRefunded,
      totalPaid: Math.max(0, roundMoney(grossPaid - totalRefunded)),
      count: Number(row.count) || 0,
    });
  }
  return map;
}

async function getEnrollmentPaymentBreakdown(
  enrollmentId: string,
  executor: Pick<typeof db, 'select'> = db
): Promise<{ grossPaid: number; totalRefunded: number; netPaid: number }> {
  const [row] = await executor
    .select({
      grossPaid: grossPaidSumSql,
      totalRefunded: totalRefundedSumSql,
    })
    .from(payments)
    .where(eq(payments.enrollmentId, enrollmentId));

  const grossPaid = roundMoney(Number(row?.grossPaid) || 0);
  const totalRefunded = roundMoney(Number(row?.totalRefunded) || 0);
  return {
    grossPaid,
    totalRefunded,
    netPaid: Math.max(0, roundMoney(grossPaid - totalRefunded)),
  };
}

async function computeEnrollmentFinanceSummary(
  enrollment: typeof enrollments.$inferSelect,
  executor: Pick<typeof db, 'select'> = db
): Promise<FinanceSummary> {
  const { grossPaid, totalRefunded } = await getEnrollmentPaymentBreakdown(
    enrollment.id,
    executor
  );
  const summary = calculateFinanceSummary({
    basePrice: enrollment.basePrice,
    discountAmount: enrollment.discountAmount,
    discountReason: enrollment.discountReason,
    status: enrollment.status,
    nextDueDate: enrollment.nextDueDate,
    grossPaid,
    totalRefunded,
  });

  return {
    ...summary,
    netPrice: roundMoney(summary.netPrice),
    grossPaid: roundMoney(summary.grossPaid),
    totalRefunded: roundMoney(summary.totalRefunded),
    totalPaid: roundMoney(summary.totalPaid),
    remaining: roundMoney(summary.remaining),
  };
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

async function computeCompanyAccountsSummary(): Promise<CompanyAccountsSummary> {
  const [[paymentSumRow], [expenseSumRow]] = await Promise.all([
    db
      .select({
        grossCollected: grossPaidSumSql,
        totalRefunded: totalRefundedSumSql,
      })
      .from(payments),
    db
      .select({
        expenses: sql<number>`coalesce(sum(${financeExpenses.amount}), 0)::double precision`,
      })
      .from(financeExpenses),
  ]);

  const grossCollected = roundMoney(Number(paymentSumRow?.grossCollected) || 0);
  const totalRefunded = roundMoney(Number(paymentSumRow?.totalRefunded) || 0);
  const collected = Math.max(0, roundMoney(grossCollected - totalRefunded));
  const mentorShare = roundMoney(collected * 0.5);
  const expenses = roundMoney(Number(expenseSumRow?.expenses) || 0);
  const cashAfterExpenses = roundMoney(collected - expenses);
  const netProfit = roundMoney(collected - mentorShare - expenses);

  return {
    grossCollected,
    totalRefunded,
    collected,
    mentorShare,
    expenses,
    cashAfterExpenses,
    netProfit,
  };
}

// ============================================================================
// A) Student Fees & Payments
// ============================================================================

export async function getFinanceSummary(): Promise<FinanceKpiSummary> {
  const enrollmentRows = await db.select().from(enrollments);
  const aggMap = await getPaymentAggMap(enrollmentRows.map((e) => e.id));
  const today = todayIsoDate();

  let netExpected = 0;
  let totalCollected = 0;
  let totalRefunded = 0;
  let totalRemaining = 0;
  let totalDiscounts = 0;
  let overdueCount = 0;

  for (const e of enrollmentRows) {
    const agg = aggMap.get(e.id) ?? {
      grossPaid: 0,
      totalRefunded: 0,
      totalPaid: 0,
      count: 0,
    };
    const summary = calculateFinanceSummary({
      basePrice: e.basePrice,
      discountAmount: e.discountAmount,
      discountReason: e.discountReason,
      status: e.status,
      nextDueDate: e.nextDueDate,
      grossPaid: agg.grossPaid,
      totalRefunded: agg.totalRefunded,
      today,
    });

    if (e.status !== 'dropped') {
      netExpected += summary.netPrice;
      totalDiscounts += e.discountAmount;
    }
    totalCollected += summary.totalPaid;
    totalRefunded += summary.totalRefunded;
    totalRemaining += summary.remaining;
    if (summary.isOverdue) {
      overdueCount += 1;
    }
  }

  netExpected = roundMoney(netExpected);
  totalCollected = roundMoney(totalCollected);
  totalRefunded = roundMoney(totalRefunded);
  totalRemaining = roundMoney(totalRemaining);
  totalDiscounts = roundMoney(totalDiscounts);

  const collectionRate =
    netExpected > 0 ? Math.min(100, Math.round((totalCollected / netExpected) * 100)) : 0;

  return {
    netExpected,
    totalCollected,
    totalRefunded,
    totalRemaining,
    totalDiscounts,
    collectionRate,
    overdueCount,
  };
}

export async function listFinanceEnrollments(
  query: ListFinanceEnrollmentsQuery
): Promise<{ enrollments: SerializedFinanceEnrollment[] }> {
  const conditions: SQL[] = [];

  if (query.cohortId) {
    conditions.push(eq(enrollments.cohortId, query.cohortId));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(
      ilike(studentUsers.name, pattern),
      ilike(studentUsers.nameAr, pattern),
      ilike(studentUsers.email, pattern)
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

  const aggMap = await getPaymentAggMap(rows.map((r) => r.enrollment.id));
  const today = todayIsoDate();

  let items = rows.map((row) => {
    const agg = aggMap.get(row.enrollment.id) ?? {
      grossPaid: 0,
      totalRefunded: 0,
      totalPaid: 0,
      count: 0,
    };
    return serializeFinanceEnrollment({
      enrollment: row.enrollment,
      student: row.student,
      cohort: row.cohort,
      track: row.track,
      mentor: row.mentor,
      grossPaid: agg.grossPaid,
      totalRefunded: agg.totalRefunded,
      paymentsCount: agg.count,
      today,
    });
  });

  if (query.status) {
    if (query.status === 'overdue') {
      items = items.filter((item) => item.isOverdue);
    } else {
      items = items.filter((item) => item.paymentStatus === query.status);
    }
  }

  return { enrollments: items };
}

export async function getFinanceEnrollmentDetail(
  actor: AuthUser,
  enrollmentId: string
): Promise<SerializedFinanceEnrollmentDetail> {
  const row = await fetchJoinedEnrollment(enrollmentId);
  if (!row) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  if (actor.role === 'mentor' && row.enrollment.mentorId !== actor.id) {
    throw new AppError(
      403,
      'Access denied. You can only view financial records of students assigned to you',
      'FORBIDDEN'
    );
  }

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.enrollmentId, enrollmentId))
    .orderBy(desc(payments.date), desc(payments.createdAt));

  const detail = serializeFinanceEnrollmentDetail({
    enrollment: row.enrollment,
    student: row.student,
    cohort: row.cohort,
    track: row.track,
    mentor: row.mentor,
    payments: paymentRows,
  });

  return {
    ...detail,
    payments: await serializePaymentsWithUrls(paymentRows),
  };
}

export async function updateEnrollmentDiscount(
  enrollmentId: string,
  input: UpdateDiscountInput
) {
  const [row] = await db
    .select({
      enrollment: enrollments,
      cohortBasePrice: cohorts.basePrice,
    })
    .from(enrollments)
    .innerJoin(cohorts, eq(enrollments.cohortId, cohorts.id))
    .where(eq(enrollments.id, enrollmentId))
    .limit(1);

  if (!row) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const nextBasePrice =
    input.basePrice !== undefined ? input.basePrice : row.enrollment.basePrice;

  if (input.discountAmount > nextBasePrice) {
    throw new AppError(
      400,
      `Discount amount (${input.discountAmount}) cannot exceed base price (${nextBasePrice})`,
      'DISCOUNT_EXCEEDS_BASE_PRICE'
    );
  }

  const updateFields: Partial<typeof enrollments.$inferInsert> = {
    discountAmount: input.discountAmount,
    updatedAt: new Date(),
  };

  if (input.basePrice !== undefined) {
    updateFields.basePrice = input.basePrice;
    updateFields.hasCustomPrice = input.basePrice !== row.cohortBasePrice;
  }

  if (input.discountReason !== undefined) {
    updateFields.discountReason = input.discountReason;
  }

  const [updated] = await db
    .update(enrollments)
    .set(updateFields)
    .where(eq(enrollments.id, enrollmentId))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const financeSummary = await computeEnrollmentFinanceSummary(updated);

  return {
    enrollment: serializeEnrollment(updated),
    financeSummary,
  };
}

export async function updateEnrollmentDueDate(
  enrollmentId: string,
  input: UpdateDueDateInput
) {
  const [updated] = await db
    .update(enrollments)
    .set({
      nextDueDate: input.nextDueDate,
      updatedAt: new Date(),
    })
    .where(eq(enrollments.id, enrollmentId))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const financeSummary = await computeEnrollmentFinanceSummary(updated);

  return {
    enrollment: serializeEnrollment(updated),
    financeSummary,
  };
}

export async function createPayment(
  enrollmentId: string,
  input: CreatePaymentInput,
  file?: Express.Multer.File
) {
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(eq(enrollments.id, enrollmentId))
    .limit(1);

  if (!enrollment) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  let receiptUrl = input.receiptUrl ?? null;
  let receiptName = input.receiptName ?? null;

  if (file) {
    const uploaded = await uploadFile({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      folder: 'receipts',
    });
    receiptUrl = uploaded.storedRef;
    receiptName = uploaded.originalName;
  }

  const [created] = await db
    .insert(payments)
    .values({
      enrollmentId: enrollment.id,
      studentId: enrollment.studentId,
      cohortId: enrollment.cohortId,
      amount: roundMoney(input.amount),
      type: 'payment',
      date: input.date,
      method: input.method,
      receiptUrl,
      receiptName,
      note: input.note ?? null,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'Failed to record payment', 'INTERNAL_SERVER_ERROR');
  }

  const financeSummary = await computeEnrollmentFinanceSummary(enrollment);

  return {
    payment: await serializePaymentWithUrl(created),
    financeSummary,
  };
}

export async function createRefund(
  enrollmentId: string,
  input: CreateRefundInput,
  file?: Express.Multer.File
) {
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(eq(enrollments.id, enrollmentId))
    .limit(1);

  if (!enrollment) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const refundAmount = roundMoney(input.amount);
  const initialBreakdown = await getEnrollmentPaymentBreakdown(enrollmentId);
  if (refundAmount > initialBreakdown.netPaid) {
    throw new AppError(
      400,
      `Refund amount (${refundAmount}) exceeds net paid balance (${initialBreakdown.netPaid})`,
      'REFUND_EXCEEDS_PAID'
    );
  }

  let receiptUrl = input.receiptUrl ?? null;
  let receiptName = input.receiptName ?? null;

  if (file) {
    const uploaded = await uploadFile({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      folder: 'receipts',
    });
    receiptUrl = uploaded.storedRef;
    receiptName = uploaded.originalName;
  }

  const result = await getTxDb().transaction(async (tx) => {
    const breakdown = await getEnrollmentPaymentBreakdown(enrollmentId, tx);
    if (refundAmount > breakdown.netPaid) {
      throw new AppError(
        400,
        `Refund amount (${refundAmount}) exceeds net paid balance (${breakdown.netPaid})`,
        'REFUND_EXCEEDS_PAID'
      );
    }

    const [created] = await tx
      .insert(payments)
      .values({
        enrollmentId: enrollment.id,
        studentId: enrollment.studentId,
        cohortId: enrollment.cohortId,
        amount: refundAmount,
        type: 'refund',
        date: input.date,
        method: input.method,
        receiptUrl,
        receiptName,
        note: input.note ?? null,
      })
      .returning();

    if (!created) {
      throw new AppError(500, 'Failed to record refund', 'INTERNAL_SERVER_ERROR');
    }

    let currentEnrollment = enrollment;
    if (input.markAsDropped && enrollment.status !== 'dropped') {
      const [updatedEnrollment] = await tx
        .update(enrollments)
        .set({
          status: 'dropped',
          updatedAt: new Date(),
        })
        .where(eq(enrollments.id, enrollmentId))
        .returning();

      if (updatedEnrollment) {
        currentEnrollment = updatedEnrollment;
      }
    }

    const financeSummary = await computeEnrollmentFinanceSummary(currentEnrollment, tx);

    return {
      created,
      financeSummary,
      status: currentEnrollment.status,
    };
  });

  return {
    refund: await serializePaymentWithUrl(result.created),
    financeSummary: result.financeSummary,
    status: result.status,
  };
}

export async function updatePayment(
  enrollmentId: string,
  paymentId: string,
  input: UpdatePaymentInput,
  file?: Express.Multer.File
) {
  const hasBodyFields = Object.values(input).some((v) => v !== undefined);
  if (!hasBodyFields && !file) {
    throw new AppError(
      400,
      'At least one field or receipt file must be provided for update',
      'VALIDATION_ERROR'
    );
  }

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(eq(enrollments.id, enrollmentId))
    .limit(1);

  if (!enrollment) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const [existingPayment] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.id, paymentId), eq(payments.enrollmentId, enrollmentId)))
    .limit(1);

  if (!existingPayment) {
    throw new AppError(404, 'Payment not found', 'PAYMENT_NOT_FOUND');
  }

  if (existingPayment.type === 'refund' && input.amount !== undefined) {
    const breakdown = await getEnrollmentPaymentBreakdown(enrollmentId);
    const otherRefunds = roundMoney(Math.max(0, breakdown.totalRefunded - existingPayment.amount));
    const maxAllowedRefund = roundMoney(Math.max(0, breakdown.grossPaid - otherRefunds));
    if (roundMoney(input.amount) > maxAllowedRefund) {
      throw new AppError(
        400,
        `Refund amount (${roundMoney(input.amount)}) exceeds net paid balance (${maxAllowedRefund})`,
        'REFUND_EXCEEDS_PAID'
      );
    }
  }

  const updates: Partial<typeof payments.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.amount !== undefined) updates.amount = roundMoney(input.amount);
  if (input.date !== undefined) updates.date = input.date;
  if (input.method !== undefined) updates.method = input.method;
  if (input.note !== undefined) updates.note = input.note;
  if (input.receiptUrl !== undefined) updates.receiptUrl = input.receiptUrl;
  if (input.receiptName !== undefined) updates.receiptName = input.receiptName;

  if (file) {
    const uploaded = await uploadFile({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      folder: 'receipts',
    });
    updates.receiptUrl = uploaded.storedRef;
    updates.receiptName = uploaded.originalName;
  }

  const [updated] = await db
    .update(payments)
    .set(updates)
    .where(and(eq(payments.id, paymentId), eq(payments.enrollmentId, enrollmentId)))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Payment not found', 'PAYMENT_NOT_FOUND');
  }

  const financeSummary = await computeEnrollmentFinanceSummary(enrollment);

  return {
    payment: await serializePaymentWithUrl(updated),
    financeSummary,
  };
}

export async function deletePayment(enrollmentId: string, paymentId: string) {
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(eq(enrollments.id, enrollmentId))
    .limit(1);

  if (!enrollment) {
    throw new AppError(404, 'Enrollment not found', 'ENROLLMENT_NOT_FOUND');
  }

  const [deleted] = await db
    .delete(payments)
    .where(and(eq(payments.id, paymentId), eq(payments.enrollmentId, enrollmentId)))
    .returning({ id: payments.id, type: payments.type });

  if (!deleted) {
    throw new AppError(404, 'Payment not found', 'PAYMENT_NOT_FOUND');
  }

  const financeSummary = await computeEnrollmentFinanceSummary(enrollment);

  return {
    message:
      deleted.type === 'refund'
        ? 'Refund deleted successfully'
        : 'Payment deleted successfully',
    financeSummary,
  };
}

// ============================================================================
// B) Student Portal & Mentor Earnings
// ============================================================================

export async function getStudentBilling(actor: AuthUser): Promise<SerializedStudentBilling> {
  const [row] = await db
    .select({
      enrollment: enrollments,
      cohort: cohorts,
      track: tracks,
      mentor: mentorUsers,
    })
    .from(enrollments)
    .innerJoin(cohorts, eq(enrollments.cohortId, cohorts.id))
    .innerJoin(tracks, eq(cohorts.trackId, tracks.id))
    .innerJoin(mentorUsers, eq(enrollments.mentorId, mentorUsers.id))
    .where(eq(enrollments.studentId, actor.id))
    .orderBy(desc(enrollments.createdAt))
    .limit(1);

  if (!row) {
    throw new AppError(404, 'No enrollment found for this student', 'ENROLLMENT_NOT_FOUND');
  }

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.enrollmentId, row.enrollment.id))
    .orderBy(desc(payments.date), desc(payments.createdAt));

  const billing = serializeStudentBilling({
    enrollment: row.enrollment,
    cohort: row.cohort,
    track: row.track,
    mentor: row.mentor,
    payments: paymentRows,
  });

  return {
    ...billing,
    payments: await serializePaymentsWithUrls(paymentRows),
  };
}

export async function getMentorEarnings(actor: AuthUser): Promise<SerializedMentorEarnings> {
  const mentorEnrollments = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(eq(enrollments.mentorId, actor.id));

  const enrollmentIds = mentorEnrollments.map((e) => e.id);
  const aggMap = await getPaymentAggMap(enrollmentIds);

  let totalStudentsCollected = 0;
  for (const id of enrollmentIds) {
    totalStudentsCollected += aggMap.get(id)?.totalPaid ?? 0;
  }

  totalStudentsCollected = roundMoney(totalStudentsCollected);
  const mentorShare = roundMoney(totalStudentsCollected * 0.5);

  return {
    mentorShare,
    totalStudentsCollected,
    sharePercentage: 50,
    studentsCount: enrollmentIds.length,
  };
}

// ============================================================================
// C) Mentor Payouts (Admin)
// ============================================================================

export async function listMentorPayouts(): Promise<{
  summary: MentorPayoutsSummary;
  payouts: SerializedMentorPayout[];
}> {
  const [payoutRows, [paymentSumRow]] = await Promise.all([
    db
      .select({
        payout: mentorPayouts,
        mentor: mentorUsers,
        cohort: cohorts,
      })
      .from(mentorPayouts)
      .innerJoin(mentorUsers, eq(mentorPayouts.mentorId, mentorUsers.id))
      .innerJoin(cohorts, eq(mentorPayouts.cohortId, cohorts.id))
      .orderBy(desc(mentorPayouts.createdAt)),
    db
      .select({
        grossCollected: grossPaidSumSql,
        totalRefunded: totalRefundedSumSql,
      })
      .from(payments),
  ]);

  const serializedPayouts = payoutRows.map((row) =>
    serializeMentorPayout({
      payout: row.payout,
      mentor: row.mentor,
      cohort: row.cohort,
    })
  );

  const grossCollected = roundMoney(Number(paymentSumRow?.grossCollected) || 0);
  const totalRefunded = roundMoney(Number(paymentSumRow?.totalRefunded) || 0);
  const studentCollected = Math.max(0, roundMoney(grossCollected - totalRefunded));
  const totalMentorPaid = roundMoney(
    serializedPayouts.reduce((sum, p) => sum + p.paidAmount, 0)
  );
  const totalMentorRemaining = roundMoney(
    serializedPayouts.reduce((sum, p) => sum + p.remainingAmount, 0)
  );
  const netProfit = roundMoney(studentCollected - totalMentorPaid);

  return {
    summary: {
      studentCollected,
      totalMentorPaid,
      totalMentorRemaining,
      netProfit,
    },
    payouts: serializedPayouts,
  };
}

export async function createMentorPayout(
  input: CreateMentorPayoutInput
): Promise<{ payout: SerializedMentorPayout }> {
  const [[mentor], [cohort]] = await Promise.all([
    db.select().from(users).where(eq(users.id, input.mentorId)).limit(1),
    db.select().from(cohorts).where(eq(cohorts.id, input.cohortId)).limit(1),
  ]);

  if (!mentor) {
    throw new AppError(404, 'Mentor not found', 'MENTOR_NOT_FOUND');
  }
  if (mentor.role !== 'mentor') {
    throw new AppError(400, 'Selected user is not a mentor', 'INVALID_MENTOR');
  }
  if (!cohort) {
    throw new AppError(404, 'Cohort not found', 'COHORT_NOT_FOUND');
  }

  const paidAmount = roundMoney(input.paidAmount ?? 0);
  const [created] = await db
    .insert(mentorPayouts)
    .values({
      mentorId: mentor.id,
      cohortId: cohort.id,
      type: input.type,
      agreedAmount: roundMoney(input.agreedAmount),
      paidAmount,
      lastPaidDate: paidAmount > 0 ? todayIsoDate() : null,
      note: input.note ?? null,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'Failed to create mentor payout', 'INTERNAL_SERVER_ERROR');
  }

  return {
    payout: serializeMentorPayout({ payout: created, mentor, cohort }),
  };
}

export async function payMentorPayout(
  payoutId: string,
  input: PayMentorPayoutInput
): Promise<{ payout: SerializedMentorPayout }> {
  const [existing] = await db
    .select({
      payout: mentorPayouts,
      mentor: mentorUsers,
      cohort: cohorts,
    })
    .from(mentorPayouts)
    .innerJoin(mentorUsers, eq(mentorPayouts.mentorId, mentorUsers.id))
    .innerJoin(cohorts, eq(mentorPayouts.cohortId, cohorts.id))
    .where(eq(mentorPayouts.id, payoutId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, 'Mentor payout not found', 'PAYOUT_NOT_FOUND');
  }

  const newPaidAmount = roundMoney(existing.payout.paidAmount + input.amount);
  const updateFields: Partial<typeof mentorPayouts.$inferInsert> = {
    paidAmount: newPaidAmount,
    lastPaidDate: todayIsoDate(),
    updatedAt: new Date(),
  };

  if (input.note !== undefined) {
    updateFields.note = input.note;
  }

  const [updated] = await db
    .update(mentorPayouts)
    .set(updateFields)
    .where(eq(mentorPayouts.id, payoutId))
    .returning();

  if (!updated) {
    throw new AppError(404, 'Mentor payout not found', 'PAYOUT_NOT_FOUND');
  }

  return {
    payout: serializeMentorPayout({
      payout: updated,
      mentor: existing.mentor,
      cohort: existing.cohort,
    }),
  };
}

export async function deleteMentorPayout(payoutId: string) {
  const [deleted] = await db
    .delete(mentorPayouts)
    .where(eq(mentorPayouts.id, payoutId))
    .returning({ id: mentorPayouts.id });

  if (!deleted) {
    throw new AppError(404, 'Mentor payout not found', 'PAYOUT_NOT_FOUND');
  }

  return {
    message: 'Mentor payout deleted successfully',
    id: deleted.id,
  };
}

// ============================================================================
// D) Company Accounts & Expenses (Admin)
// ============================================================================

export async function getCompanyAccounts(): Promise<{
  summary: CompanyAccountsSummary;
  expenses: SerializedFinanceExpense[];
}> {
  const [summary, expenseRows] = await Promise.all([
    computeCompanyAccountsSummary(),
    db
      .select()
      .from(financeExpenses)
      .orderBy(desc(financeExpenses.date), desc(financeExpenses.createdAt)),
  ]);

  return {
    summary,
    expenses: expenseRows.map(serializeFinanceExpense),
  };
}

export async function createExpense(input: CreateExpenseInput): Promise<{
  expense: SerializedFinanceExpense;
  summary: CompanyAccountsSummary;
}> {
  const [created] = await db
    .insert(financeExpenses)
    .values({
      description: input.description,
      amount: roundMoney(input.amount),
      date: input.date,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'Failed to create expense', 'INTERNAL_SERVER_ERROR');
  }

  const summary = await computeCompanyAccountsSummary();

  return {
    expense: serializeFinanceExpense(created),
    summary,
  };
}

export async function deleteExpense(expenseId: string): Promise<{
  message: string;
  summary: CompanyAccountsSummary;
}> {
  const [deleted] = await db
    .delete(financeExpenses)
    .where(eq(financeExpenses.id, expenseId))
    .returning({ id: financeExpenses.id });

  if (!deleted) {
    throw new AppError(404, 'Expense not found', 'EXPENSE_NOT_FOUND');
  }

  const summary = await computeCompanyAccountsSummary();

  return {
    message: 'Expense deleted successfully',
    summary,
  };
}
