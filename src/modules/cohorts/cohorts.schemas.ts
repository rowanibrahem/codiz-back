import { z } from 'zod';
import { isoDateSchema } from '../training/training.helpers';

export const cohortStatusSchema = z.enum(['active', 'upcoming', 'completed']);

export const listCohortsQuerySchema = z.object({
  trackId: z.string().uuid('Invalid trackId').optional(),
  status: cohortStatusSchema.optional(),
  search: z.string().trim().min(1).optional(),
});

export const createCohortSchema = z
  .object({
    trackId: z.string().uuid('Invalid trackId'),
    name: z.string().trim().min(2, 'Cohort name must be at least 2 characters'),
    nameAr: z.string().trim().min(2, 'Arabic cohort name must be at least 2 characters'),
    mentorId: z.string().uuid('Invalid mentorId'),
    basePrice: z.number().int().min(0, 'Base price must be a non-negative integer'),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    status: cohortStatusSchema.default('upcoming'),
  })
  .refine((data) => data.endDate >= data.startDate, {
    path: ['endDate'],
    message: 'End date cannot be earlier than start date',
  });

export const updateCohortSchema = z
  .object({
    trackId: z.string().uuid('Invalid trackId').optional(),
    name: z.string().trim().min(2, 'Cohort name must be at least 2 characters').optional(),
    nameAr: z.string().trim().min(2, 'Arabic cohort name must be at least 2 characters').optional(),
    mentorId: z.string().uuid('Invalid mentorId').optional(),
    basePrice: z.number().int().min(0, 'Base price must be a non-negative integer').optional(),
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
    status: cohortStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  })
  .refine(
    (data) => !(data.startDate && data.endDate && data.endDate < data.startDate),
    {
      path: ['endDate'],
      message: 'End date cannot be earlier than start date',
    }
  );

export type ListCohortsQuery = z.infer<typeof listCohortsQuerySchema>;
export type CreateCohortInput = z.infer<typeof createCohortSchema>;
export type UpdateCohortInput = z.infer<typeof updateCohortSchema>;
