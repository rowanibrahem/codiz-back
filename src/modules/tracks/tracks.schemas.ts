import { z } from 'zod';

export const createTrackSchema = z.object({
  name: z.string().trim().min(2, 'Track name must be at least 2 characters'),
  nameAr: z.string().trim().min(2, 'Arabic track name must be at least 2 characters'),
  code: z
    .string()
    .trim()
    .min(2, 'Track code must be at least 2 characters')
    .max(16, 'Track code must be at most 16 characters')
    .transform((v) => v.toUpperCase()),
});

export type CreateTrackInput = z.infer<typeof createTrackSchema>;
