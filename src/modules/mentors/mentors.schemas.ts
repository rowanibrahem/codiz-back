import { z } from 'zod';
import { normalizeEmail } from '../training/training.helpers';

export const createMentorSchema = z.object({
  name: z.string().trim().min(2, 'Mentor name must be at least 2 characters'),
  nameAr: z.string().trim().min(2, 'Arabic mentor name must be at least 2 characters'),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .transform(normalizeEmail),
  phone: z.string().trim().min(5, 'Phone number is too short').nullable().optional(),
  specialty: z.string().trim().min(2, 'Specialty must be at least 2 characters'),
  specialtyAr: z.string().trim().min(2, 'Arabic specialty must be at least 2 characters'),
  initialPassword: z
    .string()
    .min(6, 'Initial password must be at least 6 characters'),
});

export const updateMentorSchema = z
  .object({
    name: z.string().trim().min(2, 'Mentor name must be at least 2 characters').optional(),
    nameAr: z.string().trim().min(2, 'Arabic mentor name must be at least 2 characters').optional(),
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .transform(normalizeEmail)
      .optional(),
    phone: z.string().trim().min(5, 'Phone number is too short').nullable().optional(),
    specialty: z.string().trim().min(2, 'Specialty must be at least 2 characters').optional(),
    specialtyAr: z
      .string()
      .trim()
      .min(2, 'Arabic specialty must be at least 2 characters')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type CreateMentorInput = z.infer<typeof createMentorSchema>;
export type UpdateMentorInput = z.infer<typeof updateMentorSchema>;
