import { asc, eq } from 'drizzle-orm';
import { db, tracks } from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { isPgErrorCode } from '../training/training.helpers';
import { serializeTrack } from '../training/training.serializers';
import { CreateTrackInput } from './tracks.schemas';

export async function listTracks() {
  const rows = await db.select().from(tracks).orderBy(asc(tracks.name));
  return { tracks: rows.map(serializeTrack) };
}

export async function createTrack(input: CreateTrackInput) {
  const [existing] = await db
    .select({ id: tracks.id })
    .from(tracks)
    .where(eq(tracks.code, input.code))
    .limit(1);

  if (existing) {
    throw new AppError(409, `Track code "${input.code}" already exists`, 'TRACK_CODE_EXISTS');
  }

  try {
    const [created] = await db
      .insert(tracks)
      .values({
        name: input.name,
        nameAr: input.nameAr,
        code: input.code,
      })
      .returning();

    if (!created) {
      throw new AppError(500, 'Failed to create track', 'INTERNAL_SERVER_ERROR');
    }

    return { track: serializeTrack(created) };
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      throw new AppError(409, `Track code "${input.code}" already exists`, 'TRACK_CODE_EXISTS');
    }
    throw error;
  }
}
