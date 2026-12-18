import { users } from '../../db/schema';

type UserRow = typeof users.$inferSelect;

export interface SerializedUser {
  id: string;
  name: string;
  nameAr: string;
  email: string;
  role: UserRow['role'];
  phone: string | null;
  specialty: string | null;
  specialtyAr: string | null;
  avatarInitials: string;
  mustChangePassword: boolean;
  createdAt: string;
}

/** Never exposes passwordHash. */
export function serializeUser(user: UserRow): SerializedUser {
  return {
    id: user.id,
    name: user.name,
    nameAr: user.nameAr,
    email: user.email,
    role: user.role,
    phone: user.phone ?? null,
    specialty: user.specialty ?? null,
    specialtyAr: user.specialtyAr ?? null,
    avatarInitials: user.avatarInitials ?? '',
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt.toISOString(),
  };
}
