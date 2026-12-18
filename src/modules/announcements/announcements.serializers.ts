import { announcements, cohorts, users } from '../../db/schema';
import { UserRole } from '../../types/auth';

type AnnouncementRow = typeof announcements.$inferSelect;
type CohortRow = typeof cohorts.$inferSelect;
type UserRow = typeof users.$inferSelect;

export interface AnnouncementCohortSummary {
  id: string;
  name: string;
  nameAr: string;
}

export interface SerializedAnnouncement {
  id: string;
  cohortId: string | null;
  cohort: AnnouncementCohortSummary | null;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: UserRole;
  createdAt: string;
}

export function serializeAnnouncement(input: {
  announcement: AnnouncementRow;
  author: Pick<UserRow, 'id' | 'name' | 'nameAr' | 'role'>;
  cohort: Pick<CohortRow, 'id' | 'name' | 'nameAr'> | null;
}): SerializedAnnouncement {
  return {
    id: input.announcement.id,
    cohortId: input.announcement.cohortId ?? null,
    cohort: input.cohort
      ? {
          id: input.cohort.id,
          name: input.cohort.name,
          nameAr: input.cohort.nameAr,
        }
      : null,
    title: input.announcement.title,
    body: input.announcement.body,
    authorId: input.announcement.authorId,
    authorName: input.author.name,
    authorNameAr: input.author.nameAr,
    authorRole: input.author.role,
    createdAt: input.announcement.createdAt.toISOString(),
  };
}
