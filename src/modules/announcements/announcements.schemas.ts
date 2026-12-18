import { z } from 'zod';

const announcementCohortIdSchema = z.preprocess(
  (val) => {
    if (val === undefined || val === null || val === 'all' || val === '') {
      return null;
    }
    return val;
  },
  z.string().uuid('Invalid cohortId').nullable()
);

export const listAnnouncementsQuerySchema = z.object({
  cohortId: z.string().uuid('Invalid cohortId').optional(),
});

export const createAnnouncementSchema = z.object({
  cohortId: announcementCohortIdSchema,
  title: z.string().trim().min(1, 'Announcement title is required').max(255),
  body: z.string().trim().min(1, 'Announcement body is required').max(5000),
});

export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
