import bcrypt from 'bcryptjs';
import { and, desc, eq } from 'drizzle-orm';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { db, enrollments, users } from '../../db';
import { AppError } from '../../middleware/errorHandler';
import { serializeUser } from './auth.serializer';

const INVALID_CREDENTIALS = 'Invalid email or password';

function expiresInSeconds(): number {
  const raw = env.JWT_EXPIRES_IN;
  const match = /^(\d+)([smhd])?$/.exec(raw);
  if (!match) return 7 * 24 * 60 * 60;
  const n = Number(match[1]);
  const unit = { s: 1, m: 60, h: 3600, d: 86400 }[match[2] ?? 's'] as number;
  return n * unit;
}

async function findUserById(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user;
}

export async function login(emailInput: string, password: string) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, INVALID_CREDENTIALS, 'INVALID_CREDENTIALS');
  }

  const expiresIn = expiresInSeconds();
  const token = jwt.sign(
    { userId: user.id, role: user.role, email: user.email },
    env.JWT_SECRET,
    { expiresIn } as SignOptions
  );

  return { token, expiresIn, user: serializeUser(user) };
}

export async function getMe(userId: string) {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError(401, 'User no longer exists', 'UNAUTHORIZED');
  }

  let cohortId: string | null = null;
  if (user.role === 'student') {
    const [enrollment] = await db
      .select({ cohortId: enrollments.cohortId })
      .from(enrollments)
      .where(and(eq(enrollments.studentId, user.id), eq(enrollments.status, 'active')))
      .orderBy(desc(enrollments.createdAt))
      .limit(1);
    cohortId = enrollment?.cohortId ?? null;
  }

  return { user: { ...serializeUser(user), cohortId } };
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError(401, 'User no longer exists', 'UNAUTHORIZED');
  }

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }
  if (newPassword === currentPassword) {
    throw new AppError(
      400,
      'New password must be different from current password',
      'PASSWORD_UNCHANGED'
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const [updated] = await db
    .update(users)
    .set({ passwordHash, mustChangePassword: false, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning();

  if (!updated) {
    throw new AppError(401, 'User no longer exists', 'UNAUTHORIZED');
  }

  return { message: 'Password updated successfully', user: serializeUser(updated) };
}
