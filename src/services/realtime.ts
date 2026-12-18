import { createRealtime, rawSql } from '@neon/realtime/server';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export interface AnnouncementRow {
  id: string;
  cohort_id: string | null;
  title: string;
  body: string;
  author_id: string;
  created_at: string;
}

let realtimeInstance: ReturnType<typeof createRealtime> | null = null;

export function getRealtime() {
  if (!env.NEON_REALTIME_SECRET) {
    throw new AppError(
      500,
      'NEON_REALTIME_SECRET is not configured',
      'REALTIME_NOT_CONFIGURED'
    );
  }
  if (!realtimeInstance) {
    realtimeInstance = createRealtime({
      secret: env.NEON_REALTIME_SECRET,
      db: 'neondb',
    });
  }
  return realtimeInstance;
}

export async function sealAnnouncementsQuery(cohortId?: string | null) {
  const rt = getRealtime();
  const query = cohortId
    ? rawSql<AnnouncementRow>(
        'SELECT id, cohort_id, title, body, author_id, created_at FROM announcements WHERE cohort_id = $1 OR cohort_id IS NULL ORDER BY created_at DESC LIMIT 20',
        [cohortId]
      )
    : rawSql<AnnouncementRow>(
        'SELECT id, cohort_id, title, body, author_id, created_at FROM announcements ORDER BY created_at DESC LIMIT 20',
        []
      );

  const sealed = await rt.seal({ query });
  return {
    url: env.NEON_REALTIME_URL,
    sealed,
  };
}
