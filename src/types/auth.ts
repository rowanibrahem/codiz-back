export type UserRole = 'admin' | 'mentor' | 'student';

/** JWT payload issued by /auth/login. */
export interface JwtPayload {
  userId: string;
  role: UserRole;
  email: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
