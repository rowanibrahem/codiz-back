import { relations } from 'drizzle-orm';
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

// ============================================================================
// Enums
// ============================================================================

export const userRoleEnum = pgEnum('user_role', ['admin', 'mentor', 'student']);

export const cohortStatusEnum = pgEnum('cohort_status', [
  'active',
  'upcoming',
  'completed',
]);

export const enrollmentStatusEnum = pgEnum('enrollment_status', [
  'active',
  'frozen',
  'dropped',
  'graduated',
]);

export const paymentTypeEnum = pgEnum('payment_type', ['payment', 'refund']);

export const paymentMethodEnum = pgEnum('payment_method', [
  'instapay',
  'vodafone_cash',
  'cash',
  'bank_transfer',
]);

export const mentorPayoutTypeEnum = pgEnum('mentor_payout_type', [
  'fixed',
  'per_session',
]);

export const attendanceStatusEnum = pgEnum('attendance_status', [
  'present',
  'absent',
  'late',
  'excused',
]);

export const taskStatusEnum = pgEnum('task_status', [
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'done',
]);

export const taskPriorityEnum = pgEnum('task_priority', ['low', 'medium', 'high']);

export const reviewDecisionEnum = pgEnum('review_decision', [
  'approved',
  'changes_requested',
]);

// ============================================================================
// Tables
// ============================================================================

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  nameAr: text('name_ar').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRoleEnum('role').notNull(),
  phone: text('phone'),
  specialty: text('specialty'),
  specialtyAr: text('specialty_ar'),
  avatarInitials: text('avatar_initials').default('').notNull(),
  mustChangePassword: boolean('must_change_password').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const tracks = pgTable('tracks', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  nameAr: text('name_ar').notNull(),
  code: text('code').notNull().unique(),
});

export const cohorts = pgTable('cohorts', {
  id: uuid('id').defaultRandom().primaryKey(),
  trackId: uuid('track_id')
    .notNull()
    .references(() => tracks.id),
  name: text('name').notNull(),
  nameAr: text('name_ar').notNull(),
  mentorId: uuid('mentor_id')
    .notNull()
    .references(() => users.id),
  basePrice: integer('base_price').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  status: cohortStatusEnum('status').default('upcoming').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const enrollments = pgTable('enrollments', {
  id: uuid('id').defaultRandom().primaryKey(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => users.id),
  cohortId: uuid('cohort_id')
    .notNull()
    .references(() => cohorts.id),
  mentorId: uuid('mentor_id')
    .notNull()
    .references(() => users.id),
  status: enrollmentStatusEnum('status').default('active').notNull(),
  basePrice: integer('base_price').notNull(),
  hasCustomPrice: boolean('has_custom_price').default(false).notNull(),
  discountAmount: integer('discount_amount').default(0).notNull(),
  discountReason: text('discount_reason'),
  nextDueDate: date('next_due_date'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  enrollmentId: uuid('enrollment_id')
    .notNull()
    .references(() => enrollments.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id')
    .notNull()
    .references(() => users.id),
  cohortId: uuid('cohort_id')
    .notNull()
    .references(() => cohorts.id),
  amount: doublePrecision('amount').notNull(),
  type: paymentTypeEnum('type').default('payment').notNull(),
  date: date('date').notNull(),
  method: paymentMethodEnum('method').notNull(),
  receiptUrl: text('receipt_url'),
  receiptName: text('receipt_name'),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const mentorPayouts = pgTable('mentor_payouts', {
  id: uuid('id').defaultRandom().primaryKey(),
  mentorId: uuid('mentor_id')
    .notNull()
    .references(() => users.id),
  cohortId: uuid('cohort_id')
    .notNull()
    .references(() => cohorts.id),
  type: mentorPayoutTypeEnum('type').notNull(),
  agreedAmount: doublePrecision('agreed_amount').notNull(),
  paidAmount: doublePrecision('paid_amount').default(0).notNull(),
  lastPaidDate: date('last_paid_date'),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const financeExpenses = pgTable('finance_expenses', {
  id: uuid('id').defaultRandom().primaryKey(),
  description: text('description').notNull(),
  amount: doublePrecision('amount').notNull(),
  date: date('date').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  cohortId: uuid('cohort_id')
    .notNull()
    .references(() => cohorts.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  titleAr: text('title_ar').notNull(),
  date: date('date').notNull(),
  recordingUrl: text('recording_url'),
  materialsUrl: text('materials_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sessionAttendance = pgTable(
  'session_attendance',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: attendanceStatusEnum('status').notNull(),
    feedback: text('feedback'),
    rating: integer('rating'),
  },
  (table) => [
    unique('session_attendance_session_student_unique').on(table.sessionId, table.studentId),
    index('session_attendance_session_id_idx').on(table.sessionId),
    index('session_attendance_student_id_idx').on(table.studentId),
  ]
);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    code: text('code').notNull().unique(),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => cohorts.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').default('').notNull(),
    status: taskStatusEnum('status').default('todo').notNull(),
    priority: taskPriorityEnum('priority').default('medium').notNull(),
    labels: text('labels').array().default([]).notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    dueDate: date('due_date').notNull(),
    submissionUrl: text('submission_url'),
    needsChanges: boolean('needs_changes').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('tasks_cohort_id_idx').on(table.cohortId),
    index('tasks_status_idx').on(table.status),
  ]
);

export const taskAssignees = pgTable(
  'task_assignees',
  {
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.studentId] }),
    index('task_assignees_student_id_idx').on(table.studentId),
  ]
);

export const taskComments = pgTable(
  'task_comments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    body: text('body').notNull(),
    isReviewDecision: reviewDecisionEnum('is_review_decision'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('task_comments_task_id_idx').on(table.taskId)]
);

export const taskAttachments = pgTable(
  'task_attachments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    uploadedBy: uuid('uploaded_by')
      .notNull()
      .references(() => users.id),
    studentId: uuid('student_id').references(() => users.id),
    fileName: text('file_name').notNull(),
    fileUrl: text('file_url').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('task_attachments_task_id_idx').on(table.taskId),
    index('task_attachments_student_id_idx').on(table.studentId),
  ]
);

export const taskSubmissions = pgTable(
  'task_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: taskStatusEnum('status').default('todo').notNull(),
    submissionUrl: text('submission_url'),
    needsChanges: boolean('needs_changes').default(false).notNull(),
    reviewNote: text('review_note'),
    reviewedBy: uuid('reviewed_by').references(() => users.id),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('task_submissions_task_student_unique').on(table.taskId, table.studentId),
    index('task_submissions_task_id_idx').on(table.taskId),
    index('task_submissions_student_id_idx').on(table.studentId),
  ]
);

export const announcements = pgTable(
  'announcements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cohortId: uuid('cohort_id').references(() => cohorts.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    body: text('body').notNull(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('announcements_cohort_id_idx').on(table.cohortId),
    index('announcements_created_at_idx').on(table.createdAt),
  ]
);

// ============================================================================
// Relations
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  mentoredCohorts: many(cohorts),
  studentEnrollments: many(enrollments, { relationName: 'studentEnrollments' }),
  mentorEnrollments: many(enrollments, { relationName: 'mentorEnrollments' }),
  payments: many(payments),
  mentorPayouts: many(mentorPayouts),
  attendanceRecords: many(sessionAttendance),
  createdTasks: many(tasks),
  taskAssignments: many(taskAssignees),
  taskComments: many(taskComments),
  taskAttachments: many(taskAttachments, { relationName: 'uploadedTaskAttachments' }),
  studentTaskAttachments: many(taskAttachments, { relationName: 'studentTaskAttachments' }),
  taskSubmissions: many(taskSubmissions, { relationName: 'studentTaskSubmissions' }),
  reviewedTaskSubmissions: many(taskSubmissions, { relationName: 'reviewedTaskSubmissions' }),
  announcements: many(announcements),
}));

export const tracksRelations = relations(tracks, ({ many }) => ({
  cohorts: many(cohorts),
}));

export const cohortsRelations = relations(cohorts, ({ one, many }) => ({
  track: one(tracks, { fields: [cohorts.trackId], references: [tracks.id] }),
  mentor: one(users, { fields: [cohorts.mentorId], references: [users.id] }),
  enrollments: many(enrollments),
  payments: many(payments),
  mentorPayouts: many(mentorPayouts),
  sessions: many(sessions),
  tasks: many(tasks),
  announcements: many(announcements),
}));

export const enrollmentsRelations = relations(enrollments, ({ one, many }) => ({
  student: one(users, {
    fields: [enrollments.studentId],
    references: [users.id],
    relationName: 'studentEnrollments',
  }),
  mentor: one(users, {
    fields: [enrollments.mentorId],
    references: [users.id],
    relationName: 'mentorEnrollments',
  }),
  cohort: one(cohorts, { fields: [enrollments.cohortId], references: [cohorts.id] }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  enrollment: one(enrollments, { fields: [payments.enrollmentId], references: [enrollments.id] }),
  student: one(users, { fields: [payments.studentId], references: [users.id] }),
  cohort: one(cohorts, { fields: [payments.cohortId], references: [cohorts.id] }),
}));

export const mentorPayoutsRelations = relations(mentorPayouts, ({ one }) => ({
  mentor: one(users, { fields: [mentorPayouts.mentorId], references: [users.id] }),
  cohort: one(cohorts, { fields: [mentorPayouts.cohortId], references: [cohorts.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  cohort: one(cohorts, { fields: [sessions.cohortId], references: [cohorts.id] }),
  attendance: many(sessionAttendance),
}));

export const sessionAttendanceRelations = relations(sessionAttendance, ({ one }) => ({
  session: one(sessions, { fields: [sessionAttendance.sessionId], references: [sessions.id] }),
  student: one(users, { fields: [sessionAttendance.studentId], references: [users.id] }),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  cohort: one(cohorts, { fields: [tasks.cohortId], references: [cohorts.id] }),
  creator: one(users, { fields: [tasks.createdBy], references: [users.id] }),
  assignees: many(taskAssignees),
  comments: many(taskComments),
  attachments: many(taskAttachments),
  submissions: many(taskSubmissions),
}));

export const taskAssigneesRelations = relations(taskAssignees, ({ one }) => ({
  task: one(tasks, { fields: [taskAssignees.taskId], references: [tasks.id] }),
  student: one(users, { fields: [taskAssignees.studentId], references: [users.id] }),
}));

export const taskCommentsRelations = relations(taskComments, ({ one }) => ({
  task: one(tasks, { fields: [taskComments.taskId], references: [tasks.id] }),
  author: one(users, { fields: [taskComments.authorId], references: [users.id] }),
}));

export const taskAttachmentsRelations = relations(taskAttachments, ({ one }) => ({
  task: one(tasks, { fields: [taskAttachments.taskId], references: [tasks.id] }),
  uploader: one(users, {
    fields: [taskAttachments.uploadedBy],
    references: [users.id],
    relationName: 'uploadedTaskAttachments',
  }),
  student: one(users, {
    fields: [taskAttachments.studentId],
    references: [users.id],
    relationName: 'studentTaskAttachments',
  }),
}));

export const taskSubmissionsRelations = relations(taskSubmissions, ({ one }) => ({
  task: one(tasks, { fields: [taskSubmissions.taskId], references: [tasks.id] }),
  student: one(users, {
    fields: [taskSubmissions.studentId],
    references: [users.id],
    relationName: 'studentTaskSubmissions',
  }),
  reviewer: one(users, {
    fields: [taskSubmissions.reviewedBy],
    references: [users.id],
    relationName: 'reviewedTaskSubmissions',
  }),
}));

export const announcementsRelations = relations(announcements, ({ one }) => ({
  cohort: one(cohorts, { fields: [announcements.cohortId], references: [cohorts.id] }),
  author: one(users, { fields: [announcements.authorId], references: [users.id] }),
}));
