import { z } from 'zod';
import { isoDateSchema } from '../training/training.helpers';

export const paymentMethodSchema = z.enum([
  'instapay',
  'vodafone_cash',
  'cash',
  'bank_transfer',
]);

export const payoutTypeSchema = z.enum(['fixed', 'per_session']);

export const financeEnrollmentStatusFilterSchema = z.enum([
  'paid',
  'partial',
  'unpaid',
  'overdue',
]);

const optionalNullableText = (maxLen: number) =>
  z.preprocess(
    (val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed.length === 0 ? null : trimmed;
      }
      return val;
    },
    z.string().max(maxLen).nullable().optional()
  );

const optionalNullableReceiptUrl = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return val;
  },
  z
    .string()
    .refine(
      (v) => v.startsWith('/uploads/') || /^https?:\/\/.+/.test(v),
      'Invalid receipt URL'
    )
    .nullable()
    .optional()
);

export const enrollmentPaymentParamsSchema = z.object({
  enrollmentId: z.string().uuid('Invalid enrollmentId UUID parameter'),
  paymentId: z.string().uuid('Invalid paymentId UUID parameter'),
});

export const listFinanceEnrollmentsQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  cohortId: z.string().uuid('Invalid cohortId').optional(),
  status: financeEnrollmentStatusFilterSchema.optional(),
});

export const updateDiscountSchema = z.object({
  basePrice: z
    .number()
    .int('Base price must be a whole number')
    .min(0, 'Base price must be at least 0')
    .optional(),
  discountAmount: z
    .number()
    .int('Discount amount must be a whole number')
    .min(0, 'Discount amount must be at least 0'),
  discountReason: optionalNullableText(500),
});

export const updateDueDateSchema = z.object({
  nextDueDate: isoDateSchema.nullable(),
});

export const createPaymentSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a valid number' })
    .finite('Amount must be a finite number')
    .positive('Payment amount must be greater than 0'),
  date: isoDateSchema,
  method: paymentMethodSchema,
  receiptUrl: optionalNullableReceiptUrl,
  receiptName: optionalNullableText(255),
  note: optionalNullableText(500),
});

const optionalBooleanDefaultTrue = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') return true;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return val;
}, z.boolean().default(true));

export const createRefundSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a valid number' })
    .finite('Amount must be a finite number')
    .positive('Refund amount must be greater than 0'),
  date: isoDateSchema,
  method: paymentMethodSchema,
  receiptUrl: optionalNullableReceiptUrl,
  receiptName: optionalNullableText(255),
  note: optionalNullableText(500),
  markAsDropped: optionalBooleanDefaultTrue,
});

export const updatePaymentSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a valid number' })
    .finite('Amount must be a finite number')
    .positive('Payment amount must be greater than 0')
    .optional(),
  date: isoDateSchema.optional(),
  method: paymentMethodSchema.optional(),
  receiptUrl: optionalNullableReceiptUrl,
  receiptName: optionalNullableText(255),
  note: optionalNullableText(500),
});

export const createMentorPayoutSchema = z.object({
  mentorId: z.string().uuid('Invalid mentorId'),
  cohortId: z.string().uuid('Invalid cohortId'),
  type: payoutTypeSchema,
  agreedAmount: z
    .number({ invalid_type_error: 'Agreed amount must be a valid number' })
    .finite('Agreed amount must be a finite number')
    .min(0, 'Agreed amount must be at least 0'),
  paidAmount: z
    .number({ invalid_type_error: 'Paid amount must be a valid number' })
    .finite('Paid amount must be a finite number')
    .min(0, 'Paid amount must be at least 0')
    .default(0),
  note: optionalNullableText(500),
});

export const payMentorPayoutSchema = z.object({
  amount: z
    .number({ invalid_type_error: 'Payment amount must be a valid number' })
    .finite('Payment amount must be a finite number')
    .positive('Payment amount must be greater than 0'),
  note: optionalNullableText(500),
});

export const createExpenseSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Expense description is required')
    .max(500, 'Expense description is too long'),
  amount: z
    .number({ invalid_type_error: 'Expense amount must be a valid number' })
    .finite('Expense amount must be a finite number')
    .positive('Expense amount must be greater than 0'),
  date: isoDateSchema,
});

export type ListFinanceEnrollmentsQuery = z.infer<typeof listFinanceEnrollmentsQuerySchema>;
export type UpdateDiscountInput = z.infer<typeof updateDiscountSchema>;
export type UpdateDueDateInput = z.infer<typeof updateDueDateSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type CreateRefundInput = z.infer<typeof createRefundSchema>;
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;
export type CreateMentorPayoutInput = z.infer<typeof createMentorPayoutSchema>;
export type PayMentorPayoutInput = z.infer<typeof payMentorPayoutSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
