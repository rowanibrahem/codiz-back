import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { env } from '../config/env';
import {
  announcements,
  cohorts,
  db,
  enrollments,
  tracks,
  users,
} from './index';

async function seed() {
  console.log('Starting Codiz Dashboard database seed...');

  // 1. Seed demo accounts (Admin / Mentor / Student)
  const passwordHash = await bcrypt.hash('Codiz@123', 12);
  const demoUsers: (typeof users.$inferInsert)[] = [
    {
      name: 'Rowan',
      nameAr: 'روان',
      email: 'admin@codiz.tech',
      passwordHash,
      role: 'admin',
      phone: '+20 100 111 2233',
      avatarInitials: 'RW',
      mustChangePassword: false,
    },
    {
      name: 'Ahmed Hassan',
      nameAr: 'أحمد حسن',
      email: 'mentor@codiz.tech',
      passwordHash,
      role: 'mentor',
      phone: '+20 101 111 1111',
      specialty: 'Frontend & React',
      specialtyAr: 'تطوير الواجهات الأمامية و React',
      avatarInitials: 'AH',
      mustChangePassword: true,
    },
    {
      name: 'Sara Mohamed',
      nameAr: 'سارة محمد',
      email: 'student@codiz.tech',
      passwordHash,
      role: 'student',
      phone: '+20 102 222 2222',
      avatarInitials: 'SM',
      mustChangePassword: true,
    },
  ];

  for (const u of demoUsers) {
    await db
      .insert(users)
      .values(u)
      .onConflictDoUpdate({
        target: users.email,
        set: { ...u, updatedAt: new Date() },
      });
  }

  const [adminUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, 'admin@codiz.tech'))
    .limit(1);

  if (!adminUser) {
    throw new Error('Failed to seed or retrieve admin user');
  }

  // 2. Seed Core Tracks
  const coreTracks = [
    { name: 'Frontend Development', nameAr: 'تطوير الواجهات الأمامية', code: 'FE' },
    { name: 'Backend Development', nameAr: 'تطوير الأنظمة الخلفية', code: 'BE' },
    { name: 'UI/UX Design', nameAr: 'تصميم واجهات وتجربة المستخدم', code: 'UX' },
    { name: 'Full Stack Development', nameAr: 'تطوير الويب المتكامل', code: 'FS' },
  ];

  for (const track of coreTracks) {
    await db.insert(tracks).values(track).onConflictDoNothing({ target: tracks.code });
  }

  const [feTrack] = await db.select().from(tracks).where(eq(tracks.code, 'FE')).limit(1);

  const [mentor] = await db
    .select()
    .from(users)
    .where(eq(users.email, 'mentor@codiz.tech'))
    .limit(1);
  const [student1] = await db
    .select()
    .from(users)
    .where(eq(users.email, 'student@codiz.tech'))
    .limit(1);

  // 4. Seed Sample Cohort, Enrollments & Announcement (only if no cohorts exist yet)
  const existingCohorts = await db.select().from(cohorts).limit(1);

  if (existingCohorts.length === 0 && feTrack && mentor && student1) {
    const [cohort] = await db
      .insert(cohorts)
      .values({
        trackId: feTrack.id,
        name: 'Frontend Cohort 01',
        nameAr: 'دفعة الفرونت إند 01',
        mentorId: mentor.id,
        basePrice: 6000,
        startDate: '2026-01-15',
        endDate: '2026-05-15',
        status: 'active',
      })
      .returning();

    if (cohort) {
      await db.insert(enrollments).values([
        {
          studentId: student1.id,
          cohortId: cohort.id,
          mentorId: mentor.id,
          status: 'active',
          basePrice: 6000,
          discountAmount: 500,
          discountReason: 'Early bird discount',
          nextDueDate: '2026-02-15',
        },
      ]);
    }

    await db.insert(announcements).values({
      cohortId: null,
      title: 'Welcome to Codiz Dashboard',
      body: 'Welcome to the new training cohort! Check your sessions and tasks regularly.',
      authorId: adminUser.id,
    });
  }

  console.log('Seed completed successfully.');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
