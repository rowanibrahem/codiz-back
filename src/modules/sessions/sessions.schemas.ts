import { z } from 'zod';
import { isoDateSchema } from '../training/training.helpers';

export const attendanceStatusSchema = z.enum(['present', 'late', 'excused', 'absent']);

const optionalNullableUrl = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return val;
  },
  z.string().url('Invalid URL format').nullable().optional()
);

const optionalNullableFeedback = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return val;
  },
  z.string().max(1000, 'Feedback is too long').nullable().optional()
);

const optionalTrimmedTitleAr = z.preprocess(
  (val) => {
    if (val === undefined || val === null) return undefined;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    }
    return val;
  },
  z.string().min(1, 'Arabic title cannot be empty').max(255).optional()
);

export const listSessionsQuerySchema = z.object({
  cohortId: z.string().uuid('Invalid cohortId').optional(),
  search: z.string().trim().min(1).optional(),
});

export const createSessionSchema = z.object({
  cohortId: z.string().uuid('Invalid cohortId'),
  title: z.string().trim().min(1, 'Session title is required').max(255),
  titleAr: optionalTrimmedTitleAr,
  date: isoDateSchema,
  recordingUrl: optionalNullableUrl,
  materialsUrl: optionalNullableUrl,
});

export const updateSessionSchema = z
  .object({
    title: z.string().trim().min(1, 'Session title cannot be empty').max(255).optional(),
    titleAr: z.string().trim().min(1, 'Arabic title cannot be empty').max(255).optional(),
    date: isoDateSchema.optional(),
    recordingUrl: optionalNullableUrl,
    materialsUrl: optionalNullableUrl,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const attendanceRecordInputSchema = z.object({
  studentId: z.string().uuid('Invalid studentId'),
  status: attendanceStatusSchema,
  feedback: optionalNullableFeedback,
  rating: z
    .number()
    .int('Rating must be an integer')
    .min(1, 'Rating must be between 1 and 5')
    .max(5, 'Rating must be between 1 and 5')
    .nullable()
    .optional(),
});

export const upsertAttendanceSchema = z
  .object({
    records: z
      .array(attendanceRecordInputSchema)
      .min(1, 'At least one attendance record is required'),
  })
  .refine(
    (data) => {
      const ids = data.records.map((r) => r.studentId);
      return new Set(ids).size === ids.length;
    },
    { message: 'Duplicate studentId entries are not allowed in records' }
  );

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
export type UpsertAttendanceInput = z.infer<typeof upsertAttendanceSchema>;
