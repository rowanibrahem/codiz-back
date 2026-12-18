import { z } from 'zod';
import { isoDateSchema, normalizeEmail } from '../training/training.helpers';

export const studentStatusSchema = z.enum(['active', 'frozen', 'dropped', 'graduated']);

export const paymentMethodSchema = z.enum([
  'instapay',
  'vodafone_cash',
  'cash',
  'bank_transfer',
]);

export const listStudentsQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  cohortId: z.string().uuid('Invalid cohortId').optional(),
  mentorId: z.string().uuid('Invalid mentorId').optional(),
  status: studentStatusSchema.optional(),
});

export const createStudentSchema = z.object({
  name: z.string().trim().min(2, 'Student name must be at least 2 characters'),
  nameAr: z.string().trim().min(2, 'Arabic student name must be at least 2 characters'),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .transform(normalizeEmail),
  phone: z.string().trim().min(5, 'Phone number is too short').nullable().optional(),
  initialPassword: z
    .string()
    .min(6, 'Initial password must be at least 6 characters'),
  cohortId: z.string().uuid('Invalid cohortId'),
  mentorId: z.string().uuid('Invalid mentorId'),
  basePrice: z
    .number()
    .int('Base price must be a whole number')
    .min(0, 'Base price must be a non-negative integer')
    .optional(),
  discountAmount: z
    .number()
    .int()
    .min(0, 'Discount amount must be a non-negative integer')
    .default(0),
  discountReason: z.string().trim().max(500).nullable().optional(),
  nextDueDate: isoDateSchema.nullable().optional(),
  initialPaymentAmount: z
    .number()
    .int()
    .min(0, 'Initial payment amount must be a non-negative integer')
    .optional(),
  initialPaymentMethod: paymentMethodSchema.optional(),
  initialPaymentReceiptUrl: z.string().trim().url('Invalid receipt URL').nullable().optional(),
  initialPaymentReceiptName: z.string().trim().max(255).nullable().optional(),
  initialPaymentNote: z.string().trim().max(500).nullable().optional(),
});

export const updateStudentSchema = z
  .object({
    name: z.string().trim().min(2, 'Student name must be at least 2 characters').optional(),
    nameAr: z.string().trim().min(2, 'Arabic student name must be at least 2 characters').optional(),
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .transform(normalizeEmail)
      .optional(),
    phone: z.string().trim().min(5, 'Phone number is too short').nullable().optional(),
    mentorId: z.string().uuid('Invalid mentorId').optional(),
    status: studentStatusSchema.optional(),
    nextDueDate: isoDateSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>;
export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
