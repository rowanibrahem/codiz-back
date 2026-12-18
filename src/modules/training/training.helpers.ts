import { z } from 'zod';

/** Normalize email addresses consistently across auth and training modules. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Generate 2-character uppercase initials from a user's name. */
export function generateAvatarInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) return '';
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
}

/** Current UTC date as YYYY-MM-DD (matches Postgres DATE columns). */
export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Validate a YYYY-MM-DD date string and verify it represents a real calendar date. */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    const dt = new Date(Date.UTC(y!, m! - 1, d!));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m! - 1 &&
      dt.getUTCDate() === d
    );
  }, 'Invalid calendar date');

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid UUID parameter'),
});

export const enrollmentIdParamSchema = z.object({
  enrollmentId: z.string().uuid('Invalid enrollmentId UUID parameter'),
});

/** Check whether a database error (or its nested cause/sourceError) has a given Postgres SQLSTATE code. */
export function isPgErrorCode(error: unknown, code: string): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth++) {
    const record = current as Record<string, unknown>;
    if (record.code === code) return true;
    current = record.cause ?? record.sourceError;
  }
  return false;
}
