const userSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Rowan' },
    nameAr: { type: 'string', example: 'روان' },
    email: { type: 'string', example: 'admin@codiz.tech' },
    role: { type: 'string', enum: ['admin', 'mentor', 'student'] },
    phone: { type: 'string', nullable: true, example: '+20 100 111 2233' },
    specialty: { type: 'string', nullable: true },
    specialtyAr: { type: 'string', nullable: true },
    avatarInitials: { type: 'string', example: 'RW' },
    mustChangePassword: { type: 'boolean', example: false },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const trackSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Frontend Development' },
    nameAr: { type: 'string', example: 'تطوير الواجهات الأمامية' },
    code: { type: 'string', example: 'FE' },
  },
};

const cohortSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    trackId: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Frontend Cohort 01' },
    nameAr: { type: 'string', example: 'دفعة الفرونت إند 01' },
    mentorId: { type: 'string', format: 'uuid' },
    basePrice: { type: 'integer', example: 6000 },
    startDate: { type: 'string', format: 'date', example: '2026-01-15' },
    endDate: { type: 'string', format: 'date', example: '2026-05-15' },
    status: { type: 'string', enum: ['active', 'upcoming', 'completed'] },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const cohortWithStatsSchema = {
  allOf: [
    { $ref: '#/components/schemas/Cohort' },
    {
      type: 'object',
      properties: {
        track: { $ref: '#/components/schemas/Track' },
        mentor: { $ref: '#/components/schemas/User' },
        studentsCount: { type: 'integer', example: 18 },
        totalNet: { type: 'integer', example: 104000 },
        totalCollected: { type: 'integer', example: 78000 },
        collectionPercent: { type: 'integer', example: 75 },
      },
    },
  ],
};

const mentorProfileSchema = {
  allOf: [
    { $ref: '#/components/schemas/User' },
    {
      type: 'object',
      properties: {
        cohortsCount: { type: 'integer', example: 2 },
        studentsCount: { type: 'integer', example: 24 },
      },
    },
  ],
};

const financeSummarySchema = {
  type: 'object',
  properties: {
    basePrice: { type: 'integer', example: 6000 },
    discountAmount: { type: 'integer', example: 500 },
    discountReason: { type: 'string', nullable: true, example: 'Early bird discount' },
    netPrice: { type: 'integer', example: 5500 },
    grossPaid: { type: 'number', example: 2500 },
    totalRefunded: { type: 'number', example: 0 },
    totalPaid: { type: 'number', example: 2500 },
    remaining: { type: 'integer', example: 3000 },
    percentPaid: { type: 'integer', example: 45 },
    paymentStatus: { type: 'string', enum: ['paid', 'partial', 'unpaid'] },
    isOverdue: { type: 'boolean', example: false },
  },
};

const enrollmentSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    studentId: { type: 'string', format: 'uuid' },
    cohortId: { type: 'string', format: 'uuid' },
    mentorId: { type: 'string', format: 'uuid' },
    status: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
    basePrice: { type: 'integer', example: 6000 },
    hasCustomPrice: { type: 'boolean', example: false },
    discountAmount: { type: 'integer', example: 500 },
    discountReason: { type: 'string', nullable: true },
    nextDueDate: { type: 'string', format: 'date', nullable: true, example: '2026-02-15' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const paymentSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    enrollmentId: { type: 'string', format: 'uuid' },
    studentId: { type: 'string', format: 'uuid' },
    cohortId: { type: 'string', format: 'uuid' },
    amount: { type: 'number', example: 2500 },
    type: { type: 'string', enum: ['payment', 'refund'], example: 'payment' },
    date: { type: 'string', format: 'date', example: '2026-01-15' },
    method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
    receiptUrl: { type: 'string', nullable: true },
    receiptName: { type: 'string', nullable: true },
    note: { type: 'string', nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const financeKpiSummarySchema = {
  type: 'object',
  properties: {
    netExpected: { type: 'number', example: 54000 },
    totalCollected: { type: 'number', example: 32500 },
    totalRefunded: { type: 'number', example: 2000 },
    totalRemaining: { type: 'number', example: 21500 },
    totalDiscounts: { type: 'number', example: 3000 },
    collectionRate: { type: 'integer', example: 60 },
    overdueCount: { type: 'integer', example: 2 },
  },
};

const financeEnrollmentSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    status: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
    student: { $ref: '#/components/schemas/User' },
    cohort: { $ref: '#/components/schemas/Cohort' },
    track: { $ref: '#/components/schemas/Track' },
    mentor: { $ref: '#/components/schemas/User' },
    basePrice: { type: 'number', example: 6000 },
    hasCustomPrice: { type: 'boolean', example: false },
    discountAmount: { type: 'number', example: 500 },
    discountReason: { type: 'string', nullable: true, example: 'Early bird' },
    nextDueDate: { type: 'string', format: 'date', nullable: true, example: '2026-02-15' },
    netPrice: { type: 'number', example: 5500 },
    grossPaid: { type: 'number', example: 2500 },
    totalRefunded: { type: 'number', example: 0 },
    totalPaid: { type: 'number', example: 2500 },
    remaining: { type: 'number', example: 3000 },
    percentPaid: { type: 'integer', example: 45 },
    paymentStatus: { type: 'string', enum: ['paid', 'partial', 'unpaid'] },
    isOverdue: { type: 'boolean', example: false },
    paymentsCount: { type: 'integer', example: 2 },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const financeEnrollmentDetailSchema = {
  allOf: [
    { $ref: '#/components/schemas/FinanceEnrollment' },
    {
      type: 'object',
      properties: {
        payments: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
      },
    },
  ],
};

const studentBillingSchema = {
  type: 'object',
  properties: {
    enrollmentId: { type: 'string', format: 'uuid' },
    status: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
    cohort: { $ref: '#/components/schemas/Cohort' },
    track: { $ref: '#/components/schemas/Track' },
    mentor: { $ref: '#/components/schemas/User' },
    basePrice: { type: 'number', example: 6000 },
    hasCustomPrice: { type: 'boolean', example: false },
    discountAmount: { type: 'number', example: 500 },
    discountReason: { type: 'string', nullable: true },
    nextDueDate: { type: 'string', format: 'date', nullable: true },
    netPrice: { type: 'number', example: 5500 },
    grossPaid: { type: 'number', example: 2500 },
    totalRefunded: { type: 'number', example: 0 },
    totalPaid: { type: 'number', example: 2500 },
    remaining: { type: 'number', example: 3000 },
    percentPaid: { type: 'integer', example: 45 },
    paymentStatus: { type: 'string', enum: ['paid', 'partial', 'unpaid'] },
    isOverdue: { type: 'boolean', example: false },
    payments: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
  },
};

const mentorEarningsSchema = {
  type: 'object',
  properties: {
    mentorShare: { type: 'number', example: 11750 },
    totalStudentsCollected: { type: 'number', example: 23500 },
    sharePercentage: { type: 'integer', example: 50 },
    studentsCount: { type: 'integer', example: 8 },
  },
};

const mentorPayoutSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    mentorId: { type: 'string', format: 'uuid' },
    cohortId: { type: 'string', format: 'uuid' },
    mentor: { $ref: '#/components/schemas/User' },
    cohort: { $ref: '#/components/schemas/Cohort' },
    type: { type: 'string', enum: ['fixed', 'per_session'] },
    agreedAmount: { type: 'number', example: 8000 },
    paidAmount: { type: 'number', example: 4000 },
    remainingAmount: { type: 'number', example: 4000 },
    lastPaidDate: { type: 'string', format: 'date', nullable: true, example: '2026-12-18' },
    note: { type: 'string', nullable: true },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const mentorPayoutsSummarySchema = {
  type: 'object',
  properties: {
    studentCollected: { type: 'number', example: 23500 },
    totalMentorPaid: { type: 'number', example: 8000 },
    totalMentorRemaining: { type: 'number', example: 4000 },
    netProfit: { type: 'number', example: 15500 },
  },
};

const financeExpenseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    description: { type: 'string', example: 'Meta Ads' },
    amount: { type: 'number', example: 2500.5 },
    date: { type: 'string', format: 'date', example: '2026-12-18' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const companyAccountsSummarySchema = {
  type: 'object',
  properties: {
    grossCollected: { type: 'number', example: 25500 },
    totalRefunded: { type: 'number', example: 2000 },
    collected: { type: 'number', example: 23500 },
    mentorShare: { type: 'number', example: 11750 },
    expenses: { type: 'number', example: 2500 },
    cashAfterExpenses: { type: 'number', example: 21000 },
    netProfit: { type: 'number', example: 9250 },
  },
};

const sessionListItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    cohortId: { type: 'string', format: 'uuid' },
    cohort: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string', example: 'Frontend Cohort 01' },
        nameAr: { type: 'string', example: 'دفعة الفرونت إند 01' },
      },
    },
    title: { type: 'string', example: 'React Hooks Deep Dive' },
    titleAr: { type: 'string', example: 'تعمق في React Hooks' },
    date: { type: 'string', format: 'date', example: '2026-12-18' },
    recordingUrl: { type: 'string', nullable: true },
    materialsUrl: { type: 'string', nullable: true },
    attendanceCount: { type: 'integer', example: 12 },
    presentOrLateCount: { type: 'integer', example: 10 },
    isLogged: { type: 'boolean', example: true },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const sessionRosterItemSchema = {
  type: 'object',
  properties: {
    student: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string' },
        nameAr: { type: 'string' },
        email: { type: 'string', format: 'email' },
        avatarInitials: { type: 'string' },
      },
    },
    attendance: {
      type: 'object',
      nullable: true,
      properties: {
        status: { type: 'string', enum: ['present', 'late', 'excused', 'absent'] },
        feedback: { type: 'string', nullable: true },
        rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
      },
    },
  },
};

const attendanceRecordSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    sessionId: { type: 'string', format: 'uuid' },
    studentId: { type: 'string', format: 'uuid' },
    status: { type: 'string', enum: ['present', 'late', 'excused', 'absent'] },
    feedback: { type: 'string', nullable: true },
    rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
  },
};

const taskAssigneeSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Sara Mohamed' },
    nameAr: { type: 'string', example: 'سارة محمد' },
    avatarInitials: { type: 'string', example: 'SM' },
  },
};

const taskCommentSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    taskId: { type: 'string', format: 'uuid' },
    authorId: { type: 'string', format: 'uuid' },
    authorName: { type: 'string', example: 'Ahmed Hassan' },
    authorNameAr: { type: 'string', example: 'أحمد حسن' },
    authorRole: { type: 'string', enum: ['admin', 'mentor', 'student'] },
    body: { type: 'string', example: 'Great work! Clean component structure.' },
    isReviewDecision: {
      type: 'string',
      enum: ['approved', 'changes_requested'],
      nullable: true,
    },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const taskAttachmentSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    taskId: { type: 'string', format: 'uuid' },
    uploadedBy: { type: 'string', format: 'uuid' },
    studentId: {
      type: 'string',
      format: 'uuid',
      nullable: true,
      description: 'null for general mentor/admin task attachments; student UUID for student submission files',
    },
    fileName: { type: 'string', example: 'wireframe.png' },
    fileUrl: {
      type: 'string',
      format: 'uri',
      example: 'https://storage.example.com/task-attachments/wireframe.png?signature=...',
      description: 'Resolved signed download URL (or local /uploads/ path) refreshed on every request',
    },
    mimeType: {
      type: 'string',
      enum: [
        'image/png',
        'image/jpeg',
        'image/webp',
        'application/pdf',
        'application/zip',
        'text/plain',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ],
      example: 'image/png',
    },
    sizeBytes: { type: 'integer', example: 245760 },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const taskSubmissionSummarySchema = {
  type: 'object',
  properties: {
    total: { type: 'integer', example: 12 },
    submitted: { type: 'integer', example: 8 },
    inReview: { type: 'integer', example: 3 },
    done: { type: 'integer', example: 5 },
  },
};

const taskSubmissionSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    taskId: { type: 'string', format: 'uuid' },
    studentId: { type: 'string', format: 'uuid' },
    student: { $ref: '#/components/schemas/TaskAssignee' },
    status: {
      type: 'string',
      enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'],
      example: 'in_review',
    },
    submissionUrl: { type: 'string', format: 'uri', nullable: true },
    needsChanges: { type: 'boolean', example: false },
    reviewNote: { type: 'string', nullable: true },
    reviewedBy: { type: 'string', format: 'uuid', nullable: true },
    submittedAt: { type: 'string', format: 'date-time', nullable: true },
    reviewedAt: { type: 'string', format: 'date-time', nullable: true },
    attachments: { type: 'array', items: { $ref: '#/components/schemas/TaskAttachment' } },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const taskItemSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    code: { type: 'string', example: 'CDZ-101' },
    cohortId: { type: 'string', format: 'uuid' },
    title: { type: 'string', example: 'Build Responsive Navbar Component' },
    description: { type: 'string', example: 'Implement mobile drawer and keyboard navigation.' },
    status: {
      type: 'string',
      enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'],
      example: 'todo',
    },
    priority: { type: 'string', enum: ['low', 'medium', 'high'], example: 'medium' },
    labels: { type: 'array', items: { type: 'string' }, example: ['frontend', 'ui'] },
    createdBy: { type: 'string', format: 'uuid' },
    dueDate: { type: 'string', format: 'date', example: '2026-12-25' },
    submissionUrl: { type: 'string', format: 'uri', nullable: true },
    needsChanges: { type: 'boolean', example: false },
    assigneeIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
    assignees: { type: 'array', items: { $ref: '#/components/schemas/TaskAssignee' } },
    commentsCount: { type: 'integer', example: 2 },
    comments: { type: 'array', items: { $ref: '#/components/schemas/TaskComment' } },
    attachments: { type: 'array', items: { $ref: '#/components/schemas/TaskAttachment' } },
    submissionSummary: { $ref: '#/components/schemas/TaskSubmissionSummary' },
    mySubmission: {
      allOf: [{ $ref: '#/components/schemas/TaskSubmission' }],
      nullable: true,
    },
    submissions: { type: 'array', items: { $ref: '#/components/schemas/TaskSubmission' } },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const announcementSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    cohortId: { type: 'string', format: 'uuid', nullable: true },
    cohort: {
      type: 'object',
      nullable: true,
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string', example: 'Frontend Cohort 01' },
        nameAr: { type: 'string', example: 'دفعة الفرونت إند 01' },
      },
    },
    title: { type: 'string', example: 'Demo Day Schedule Updated' },
    body: { type: 'string', example: 'Final project presentations start Saturday at 7 PM.' },
    authorId: { type: 'string', format: 'uuid' },
    authorName: { type: 'string', example: 'Rowan' },
    authorNameAr: { type: 'string', example: 'روان' },
    authorRole: { type: 'string', enum: ['admin', 'mentor', 'student'] },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const studentListItemSchema = {
  type: 'object',
  properties: {
    enrollmentId: { type: 'string', format: 'uuid' },
    student: { $ref: '#/components/schemas/User' },
    cohort: { $ref: '#/components/schemas/Cohort' },
    track: { $ref: '#/components/schemas/Track' },
    mentor: { $ref: '#/components/schemas/User' },
    status: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
    nextDueDate: { type: 'string', format: 'date', nullable: true },
    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const studentSessionSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    cohortId: { type: 'string', format: 'uuid' },
    title: { type: 'string' },
    titleAr: { type: 'string' },
    date: { type: 'string', format: 'date' },
    recordingUrl: { type: 'string', nullable: true },
    materialsUrl: { type: 'string', nullable: true },
    attendanceStatus: {
      type: 'string',
      enum: ['present', 'absent', 'late', 'excused'],
      nullable: true,
    },
    feedback: { type: 'string', nullable: true },
    rating: { type: 'integer', nullable: true },
  },
};

const studentTaskSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    code: { type: 'string', example: 'FE-01' },
    cohortId: { type: 'string', format: 'uuid' },
    title: { type: 'string' },
    description: { type: 'string', nullable: true },
    status: { type: 'string', enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'] },
    priority: { type: 'string', enum: ['low', 'medium', 'high'] },
    labels: { type: 'array', items: { type: 'string' } },
    dueDate: { type: 'string', format: 'date', nullable: true },
    submissionUrl: { type: 'string', nullable: true },
    needsChanges: { type: 'boolean' },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const studentProfile360Schema = {
  type: 'object',
  properties: {
    student: { $ref: '#/components/schemas/User' },
    enrollment: { $ref: '#/components/schemas/Enrollment' },
    cohort: { $ref: '#/components/schemas/Cohort' },
    track: { $ref: '#/components/schemas/Track' },
    mentor: { $ref: '#/components/schemas/User' },
    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
    payments: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
    attendanceSummary: {
      type: 'object',
      properties: {
        rate: { type: 'integer', example: 90 },
        totalSessions: { type: 'integer', example: 10 },
        present: { type: 'integer', example: 8 },
        late: { type: 'integer', example: 1 },
        excused: { type: 'integer', example: 0 },
        absent: { type: 'integer', example: 1 },
      },
    },
    sessions: { type: 'array', items: { $ref: '#/components/schemas/StudentSession' } },
    tasks: { type: 'array', items: { $ref: '#/components/schemas/StudentTask' } },
  },
};

const errorRef = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const secured = [{ bearerAuth: [] }];

const uuidPathParam = (name: string, description: string) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', format: 'uuid' },
});

export const swaggerSpec = {
  openapi: '3.0.3',
  info: { title: 'Codiz API', version: '1.0.0', description: 'Codiz Dashboard backend API' },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Health', description: 'Service and database health checks' },
    { name: 'Auth', description: 'Authentication and account endpoints' },
    { name: 'Tracks', description: 'Training tracks management' },
    { name: 'Cohorts', description: 'Training cohorts and financial rollups' },
    { name: 'Mentors', description: 'Mentor accounts and workload summaries' },
    { name: 'Students', description: 'Student accounts, enrollments, and 360-degree profiles' },
    { name: 'Finance', description: 'Student fees, receipts, mentor payouts, and company accounts' },
    { name: 'Sessions', description: 'Training sessions, fast attendance tracking, and feedback' },
    { name: 'Tasks', description: 'Kanban task board, submissions, reviews, and comments' },
    { name: 'Announcements', description: 'Cohort-specific and global training announcements' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'UNAUTHORIZED' },
              message: { type: 'string' },
              details: { type: 'object', nullable: true },
            },
          },
        },
      },
      User: userSchema,
      UserWithCohort: {
        allOf: [
          { $ref: '#/components/schemas/User' },
          { type: 'object', properties: { cohortId: { type: 'string', format: 'uuid', nullable: true } } },
        ],
      },
      Track: trackSchema,
      Cohort: cohortSchema,
      CohortWithStats: cohortWithStatsSchema,
      MentorProfile: mentorProfileSchema,
      FinanceSummary: financeSummarySchema,
      Enrollment: enrollmentSchema,
      Payment: paymentSchema,
      StudentListItem: studentListItemSchema,
      StudentSession: studentSessionSchema,
      StudentTask: studentTaskSchema,
      StudentProfile360: studentProfile360Schema,
      FinanceKpiSummary: financeKpiSummarySchema,
      FinanceEnrollment: financeEnrollmentSchema,
      FinanceEnrollmentDetail: financeEnrollmentDetailSchema,
      StudentBilling: studentBillingSchema,
      MentorEarnings: mentorEarningsSchema,
      MentorPayout: mentorPayoutSchema,
      MentorPayoutsSummary: mentorPayoutsSummarySchema,
      FinanceExpense: financeExpenseSchema,
      CompanyAccountsSummary: companyAccountsSummarySchema,
      SessionListItem: sessionListItemSchema,
      SessionRosterItem: sessionRosterItemSchema,
      AttendanceRecord: attendanceRecordSchema,
      TaskAssignee: taskAssigneeSchema,
      TaskComment: taskCommentSchema,
      TaskAttachment: taskAttachmentSchema,
      TaskSubmissionSummary: taskSubmissionSummarySchema,
      TaskSubmission: taskSubmissionSchema,
      TaskItem: taskItemSchema,
      Announcement: announcementSchema,
    },
  },
  paths: {
    // =========================================================================
    // Health
    // =========================================================================
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API service and Neon database health (also available at /health and /api/v1/health)',
        responses: {
          200: {
            description: 'Service and database are healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    service: { type: 'string', example: 'codiz-back' },
                    environment: { type: 'string', example: 'production' },
                    branch: { type: 'string', nullable: true },
                    timestamp: { type: 'string', format: 'date-time' },
                    database: {
                      type: 'object',
                      properties: {
                        ok: { type: 'boolean', example: true },
                        latencyMs: { type: 'integer', example: 25 },
                      },
                    },
                  },
                },
              },
            },
          },
          503: { description: 'Database connection failed' },
        },
      },
    },

    // =========================================================================
    // Auth
    // =========================================================================
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login with email and password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'admin@codiz.tech' },
                  password: { type: 'string', example: 'Codiz@123' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Logged in',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string', description: 'Access token (alias for backward compatibility)' },
                    accessToken: { type: 'string' },
                    refreshToken: { type: 'string' },
                    expiresIn: { type: 'integer', example: 900, description: 'Access token TTL in seconds' },
                    refreshExpiresIn: { type: 'integer', example: 604800, description: 'Refresh token TTL in seconds' },
                    user: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Invalid email or password'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Exchange a valid refresh token for a new access and refresh token pair',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Tokens refreshed',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string' },
                    accessToken: { type: 'string' },
                    refreshToken: { type: 'string' },
                    expiresIn: { type: 'integer', example: 900 },
                    refreshExpiresIn: { type: 'integer', example: 604800 },
                    user: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Invalid or expired refresh token'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current user',
        security: secured,
        responses: {
          200: {
            description: 'Current user',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/UserWithCohort' } },
                },
              },
            },
          },
          401: errorRef('Missing/invalid token or user deleted'),
          403: errorRef('Forbidden'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change current user password',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: { type: 'string' },
                  newPassword: { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Password updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Password updated successfully' },
                    user: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error / current password incorrect / same password'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout',
        security: secured,
        responses: {
          200: {
            description: 'Logged out',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { message: { type: 'string', example: 'Logged out successfully' } },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Tracks
    // =========================================================================
    '/api/v1/tracks': {
      get: {
        tags: ['Tracks'],
        summary: 'List all training tracks',
        description: 'Accessible to admin, mentor, and student.',
        security: secured,
        responses: {
          200: {
            description: 'List of tracks',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    tracks: { type: 'array', items: { $ref: '#/components/schemas/Track' } },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Tracks'],
        summary: 'Create a training track (admin only)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'nameAr', 'code'],
                properties: {
                  name: { type: 'string', example: 'Mobile Development' },
                  nameAr: { type: 'string', example: 'تطوير تطبيقات الموبايل' },
                  code: { type: 'string', example: 'MOB' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Track created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { track: { $ref: '#/components/schemas/Track' } },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          409: errorRef('Track code already exists'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Cohorts
    // =========================================================================
    '/api/v1/cohorts': {
      get: {
        tags: ['Cohorts'],
        summary: 'List cohorts scoped by role with statistics',
        description:
          'Admin sees all cohorts, mentor sees assigned cohorts only, student sees enrolled cohorts only.',
        security: secured,
        parameters: [
          {
            name: 'trackId',
            in: 'query',
            required: false,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['active', 'upcoming', 'completed'] },
          },
          {
            name: 'search',
            in: 'query',
            required: false,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'List of cohorts with track, mentor, and collection stats',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    cohorts: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/CohortWithStats' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid query filter'),
          401: errorRef('Unauthorized'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Cohorts'],
        summary: 'Create a cohort (admin only)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'trackId',
                  'name',
                  'nameAr',
                  'mentorId',
                  'basePrice',
                  'startDate',
                  'endDate',
                ],
                properties: {
                  trackId: { type: 'string', format: 'uuid' },
                  name: { type: 'string', example: 'Frontend Cohort 02' },
                  nameAr: { type: 'string', example: 'دفعة الفرونت إند 02' },
                  mentorId: { type: 'string', format: 'uuid' },
                  basePrice: { type: 'integer', minimum: 0, example: 6500 },
                  startDate: { type: 'string', format: 'date', example: '2026-06-01' },
                  endDate: { type: 'string', format: 'date', example: '2026-10-01' },
                  status: {
                    type: 'string',
                    enum: ['active', 'upcoming', 'completed'],
                    default: 'upcoming',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Cohort created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { cohort: { $ref: '#/components/schemas/CohortWithStats' } },
                },
              },
            },
          },
          400: errorRef('Validation error or user is not a mentor'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Track or mentor not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/cohorts/{id}': {
      patch: {
        tags: ['Cohorts'],
        summary: 'Update a cohort (admin only)',
        description:
          'Updates one or more cohort fields. When basePrice changes, all enrollments in the cohort have their basePrice updated.',
        security: secured,
        parameters: [uuidPathParam('id', 'Cohort UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  trackId: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  nameAr: { type: 'string' },
                  mentorId: { type: 'string', format: 'uuid' },
                  basePrice: { type: 'integer', minimum: 0 },
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  status: { type: 'string', enum: ['active', 'upcoming', 'completed'] },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Cohort updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { cohort: { $ref: '#/components/schemas/CohortWithStats' } },
                },
              },
            },
          },
          400: errorRef('Validation error / empty PATCH / invalid dates or mentor'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Cohort, track, or mentor not found'),
          500: errorRef('Internal server error'),
        },
      },
      delete: {
        tags: ['Cohorts'],
        summary: 'Delete a cohort (admin only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Cohort UUID')],
        responses: {
          200: {
            description: 'Cohort deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Cohort deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Cohort not found'),
          409: errorRef('Cohort has enrolled students or linked records'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Mentors
    // =========================================================================
    '/api/v1/mentors': {
      get: {
        tags: ['Mentors'],
        summary: 'List all mentors with cohort and student counts',
        description: 'Accessible to admin and mentor.',
        security: secured,
        responses: {
          200: {
            description: 'List of mentors',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    mentors: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/MentorProfile' },
                    },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Mentors'],
        summary: 'Create a mentor account (admin only)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'name',
                  'nameAr',
                  'email',
                  'specialty',
                  'specialtyAr',
                  'initialPassword',
                ],
                properties: {
                  name: { type: 'string', example: 'Khaled Adel' },
                  nameAr: { type: 'string', example: 'خالد عادل' },
                  email: { type: 'string', format: 'email', example: 'khaled@codiz.tech' },
                  phone: { type: 'string', nullable: true, example: '+20 100 555 4433' },
                  specialty: { type: 'string', example: 'Backend & Node.js' },
                  specialtyAr: { type: 'string', example: 'تطوير الأنظمة الخلفية و Node.js' },
                  initialPassword: { type: 'string', minLength: 6, example: 'Mentor@123' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Mentor created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { mentor: { $ref: '#/components/schemas/MentorProfile' } },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          409: errorRef('Email address already in use'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/mentors/{id}': {
      patch: {
        tags: ['Mentors'],
        summary: 'Update a mentor profile (admin only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Mentor user UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  nameAr: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  phone: { type: 'string', nullable: true },
                  specialty: { type: 'string' },
                  specialtyAr: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Mentor updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { mentor: { $ref: '#/components/schemas/MentorProfile' } },
                },
              },
            },
          },
          400: errorRef('Validation error / empty PATCH'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Mentor not found'),
          409: errorRef('Email address already in use'),
          500: errorRef('Internal server error'),
        },
      },
      delete: {
        tags: ['Mentors'],
        summary: 'Delete a mentor (admin only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Mentor user UUID')],
        responses: {
          200: {
            description: 'Mentor deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Mentor deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Mentor not found'),
          409: errorRef('Mentor is assigned to active cohorts or linked records'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Students
    // =========================================================================
    '/api/v1/students': {
      get: {
        tags: ['Students'],
        summary: 'List student enrollments scoped by role',
        description: 'Admin sees all students; mentor sees only students assigned to them.',
        security: secured,
        parameters: [
          { name: 'search', in: 'query', required: false, schema: { type: 'string' } },
          {
            name: 'cohortId',
            in: 'query',
            required: false,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'mentorId',
            in: 'query',
            required: false,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
          },
        ],
        responses: {
          200: {
            description: 'List of students with enrollment and financial summary',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    students: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/StudentListItem' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid query filter'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Students'],
        summary: 'Create a student account, enrollment, and optional initial payment (admin only)',
        description: 'Executed atomically in a single database transaction.',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'nameAr', 'email', 'initialPassword', 'cohortId', 'mentorId'],
                properties: {
                  name: { type: 'string', example: 'Youssef Tarek' },
                  nameAr: { type: 'string', example: 'يوسف طارق' },
                  email: { type: 'string', format: 'email', example: 'youssef@codiz.tech' },
                  phone: { type: 'string', nullable: true, example: '+20 111 222 3344' },
                  initialPassword: { type: 'string', minLength: 6, example: 'Student@123' },
                  cohortId: { type: 'string', format: 'uuid' },
                  mentorId: { type: 'string', format: 'uuid' },
                  basePrice: {
                    type: 'integer',
                    minimum: 0,
                    example: 5000,
                    description: 'Optional custom base price for this student (defaults to cohort.basePrice)',
                  },
                  discountAmount: { type: 'integer', minimum: 0, default: 0, example: 500 },
                  discountReason: { type: 'string', nullable: true, example: 'Referral discount' },
                  nextDueDate: {
                    type: 'string',
                    format: 'date',
                    nullable: true,
                    example: '2026-03-01',
                  },
                  initialPaymentAmount: { type: 'integer', minimum: 0, example: 2000 },
                  initialPaymentMethod: {
                    type: 'string',
                    enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'],
                    example: 'instapay',
                  },
                  initialPaymentReceiptUrl: { type: 'string', format: 'uri', nullable: true },
                  initialPaymentReceiptName: { type: 'string', nullable: true },
                  initialPaymentNote: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Student and enrollment created',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/StudentListItem' },
              },
            },
          },
          400: errorRef('Validation error or invalid mentor'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Cohort or mentor not found'),
          409: errorRef('Email address already in use'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/students/{enrollmentId}/profile': {
      get: {
        tags: ['Students'],
        summary: 'Get Student 360-degree profile',
        description:
          'Accessible to admin or the mentor assigned to this enrollment (403 otherwise).',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        responses: {
          200: {
            description: 'Complete student profile with finance, attendance, sessions, and tasks',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/StudentProfile360' },
              },
            },
          },
          400: errorRef('Invalid enrollmentId'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (not assigned mentor or student role)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/students/{enrollmentId}': {
      patch: {
        tags: ['Students'],
        summary: 'Update student profile or enrollment fields (admin only)',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  nameAr: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  phone: { type: 'string', nullable: true },
                  mentorId: { type: 'string', format: 'uuid' },
                  status: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
                  nextDueDate: { type: 'string', format: 'date', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Student enrollment updated',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/StudentListItem' },
              },
            },
          },
          400: errorRef('Validation error / empty PATCH / invalid mentor'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment or mentor not found'),
          409: errorRef('Email address already in use'),
          500: errorRef('Internal server error'),
        },
      },
      delete: {
        tags: ['Students'],
        summary: 'Delete a student enrollment (admin only)',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        responses: {
          200: {
            description: 'Enrollment deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Enrollment deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Finance
    // =========================================================================
    '/api/v1/finance/summary': {
      get: {
        tags: ['Finance'],
        summary: 'Get student fees KPI summary (admin only)',
        security: secured,
        responses: {
          200: {
            description: 'Student fees KPI summary',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/FinanceKpiSummary' },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments': {
      get: {
        tags: ['Finance'],
        summary: 'List student enrollments with financial metrics (admin only)',
        security: secured,
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by student name or email' },
          { name: 'cohortId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['paid', 'partial', 'unpaid', 'overdue'] } },
        ],
        responses: {
          200: {
            description: 'List of enrollment financial records',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    enrollments: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/FinanceEnrollment' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid query parameters'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments/{enrollmentId}': {
      get: {
        tags: ['Finance'],
        summary: 'Get full student financial profile and payments (admin or assigned mentor)',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        responses: {
          200: {
            description: 'Full financial record with payment history',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/FinanceEnrollmentDetail' },
              },
            },
          },
          400: errorRef('Invalid UUID'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments/{enrollmentId}/discount': {
      patch: {
        tags: ['Finance'],
        summary: 'Update enrollment discount and optional custom basePrice (admin only)',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['discountAmount'],
                properties: {
                  basePrice: {
                    type: 'integer',
                    minimum: 0,
                    example: 5000,
                    description: 'Optional custom base price (sets hasCustomPrice = basePrice !== cohort.basePrice)',
                  },
                  discountAmount: { type: 'integer', minimum: 0, example: 500 },
                  discountReason: { type: 'string', nullable: true, example: 'Early bird discount' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Discount updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    enrollment: { $ref: '#/components/schemas/Enrollment' },
                    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error or discount exceeds basePrice'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments/{enrollmentId}/due-date': {
      patch: {
        tags: ['Finance'],
        summary: 'Update enrollment next due date (admin only)',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nextDueDate'],
                properties: {
                  nextDueDate: { type: 'string', format: 'date', nullable: true, example: '2026-12-30' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Next due date updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    enrollment: { $ref: '#/components/schemas/Enrollment' },
                    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments/{enrollmentId}/payments': {
      post: {
        tags: ['Finance'],
        summary: 'Record a student payment with optional receipt upload (admin only)',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['amount', 'date', 'method'],
                properties: {
                  amount: { type: 'number', example: 2500 },
                  date: { type: 'string', format: 'date', example: '2026-12-18' },
                  method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
                  note: { type: 'string', nullable: true },
                  receipt: { type: 'string', format: 'binary', description: 'PNG, JPEG, WebP, or PDF (max 5 MB)' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                required: ['amount', 'date', 'method'],
                properties: {
                  amount: { type: 'number', example: 2500 },
                  date: { type: 'string', format: 'date', example: '2026-12-18' },
                  method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
                  receiptUrl: { type: 'string', nullable: true },
                  receiptName: { type: 'string', nullable: true },
                  note: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Payment recorded',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    payment: { $ref: '#/components/schemas/Payment' },
                    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error / invalid file type / file too large'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments/{enrollmentId}/refunds': {
      post: {
        tags: ['Finance'],
        summary: 'Record a full or partial student refund with optional receipt upload (admin only)',
        description:
          'Creates a payment ledger row with type="refund". Rejects with 400 REFUND_EXCEEDS_PAID if amount exceeds current net paid balance (grossPaid - totalRefunded). Optionally marks the enrollment as dropped in the same transaction.',
        security: secured,
        parameters: [uuidPathParam('enrollmentId', 'Enrollment UUID')],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['amount', 'date', 'method'],
                properties: {
                  amount: { type: 'number', example: 1500 },
                  date: { type: 'string', format: 'date', example: '2026-12-31' },
                  method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
                  note: { type: 'string', nullable: true, example: 'Student withdrew after week 2' },
                  markAsDropped: { type: 'boolean', default: true },
                  receipt: { type: 'string', format: 'binary', description: 'PNG, JPEG, WebP, or PDF (max 5 MB)' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                required: ['amount', 'date', 'method'],
                properties: {
                  amount: { type: 'number', example: 1500 },
                  date: { type: 'string', format: 'date', example: '2026-12-31' },
                  method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
                  receiptUrl: { type: 'string', nullable: true },
                  receiptName: { type: 'string', nullable: true },
                  note: { type: 'string', nullable: true, example: 'Student withdrew after week 2' },
                  markAsDropped: { type: 'boolean', default: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Refund recorded',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    refund: { $ref: '#/components/schemas/Payment' },
                    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
                    status: { type: 'string', enum: ['active', 'frozen', 'dropped', 'graduated'] },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error / REFUND_EXCEEDS_PAID / invalid file type / file too large'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/enrollments/{enrollmentId}/payments/{paymentId}': {
      patch: {
        tags: ['Finance'],
        summary: 'Update a student payment or replace receipt (admin only)',
        security: secured,
        parameters: [
          uuidPathParam('enrollmentId', 'Enrollment UUID'),
          uuidPathParam('paymentId', 'Payment UUID'),
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  amount: { type: 'number' },
                  date: { type: 'string', format: 'date' },
                  method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
                  note: { type: 'string', nullable: true },
                  receipt: { type: 'string', format: 'binary' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  amount: { type: 'number' },
                  date: { type: 'string', format: 'date' },
                  method: { type: 'string', enum: ['instapay', 'vodafone_cash', 'cash', 'bank_transfer'] },
                  receiptUrl: { type: 'string', nullable: true },
                  receiptName: { type: 'string', nullable: true },
                  note: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Payment updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    payment: { $ref: '#/components/schemas/Payment' },
                    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error or empty PATCH'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment or payment not found'),
          500: errorRef('Internal server error'),
        },
      },
      delete: {
        tags: ['Finance'],
        summary: 'Delete a student payment or refund (admin only)',
        security: secured,
        parameters: [
          uuidPathParam('enrollmentId', 'Enrollment UUID'),
          uuidPathParam('paymentId', 'Payment UUID'),
        ],
        responses: {
          200: {
            description: 'Payment or refund deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Payment deleted successfully' },
                    financeSummary: { $ref: '#/components/schemas/FinanceSummary' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Enrollment or payment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/my-billing': {
      get: {
        tags: ['Finance'],
        summary: 'Get logged-in student personal billing and receipts (student only)',
        security: secured,
        responses: {
          200: {
            description: 'Student billing details',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/StudentBilling' },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (student only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/my-earnings': {
      get: {
        tags: ['Finance'],
        summary: 'Get logged-in mentor earnings (50% of assigned students collected) (mentor only)',
        security: secured,
        responses: {
          200: {
            description: 'Mentor earnings summary',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/MentorEarnings' },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (mentor only)'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/mentor-payouts': {
      get: {
        tags: ['Finance'],
        summary: 'List mentor payout agreements and summary (admin only)',
        security: secured,
        responses: {
          200: {
            description: 'Mentor payouts summary and list',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    summary: { $ref: '#/components/schemas/MentorPayoutsSummary' },
                    payouts: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/MentorPayout' },
                    },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Finance'],
        summary: 'Create a mentor payout agreement (admin only)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['mentorId', 'cohortId', 'type', 'agreedAmount'],
                properties: {
                  mentorId: { type: 'string', format: 'uuid' },
                  cohortId: { type: 'string', format: 'uuid' },
                  type: { type: 'string', enum: ['fixed', 'per_session'] },
                  agreedAmount: { type: 'number', minimum: 0, example: 8000 },
                  paidAmount: { type: 'number', minimum: 0, default: 0, example: 0 },
                  note: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Mentor payout created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    payout: { $ref: '#/components/schemas/MentorPayout' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error or invalid mentor'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Mentor or cohort not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/mentor-payouts/{id}/pay': {
      post: {
        tags: ['Finance'],
        summary: 'Record a payment toward a mentor payout (admin only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Mentor payout UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['amount'],
                properties: {
                  amount: { type: 'number', exclusiveMinimum: 0, example: 2000 },
                  note: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Mentor payout updated with payment',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    payout: { $ref: '#/components/schemas/MentorPayout' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Mentor payout not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/mentor-payouts/{id}': {
      delete: {
        tags: ['Finance'],
        summary: 'Delete a mentor payout agreement (admin only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Mentor payout UUID')],
        responses: {
          200: {
            description: 'Mentor payout deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Mentor payout deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Mentor payout not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/company-accounts': {
      get: {
        tags: ['Finance'],
        summary: 'Get company accounts summary and expense list (admin only)',
        security: secured,
        responses: {
          200: {
            description: 'Company accounts summary and expenses',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    summary: { $ref: '#/components/schemas/CompanyAccountsSummary' },
                    expenses: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/FinanceExpense' },
                    },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/expenses': {
      post: {
        tags: ['Finance'],
        summary: 'Create a company expense (admin only)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['description', 'amount', 'date'],
                properties: {
                  description: { type: 'string', example: 'Meta Ads' },
                  amount: { type: 'number', exclusiveMinimum: 0, example: 2500.5 },
                  date: { type: 'string', format: 'date', example: '2026-12-18' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Expense created with updated company summary',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    expense: { $ref: '#/components/schemas/FinanceExpense' },
                    summary: { $ref: '#/components/schemas/CompanyAccountsSummary' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/finance/expenses/{id}': {
      delete: {
        tags: ['Finance'],
        summary: 'Delete a company expense (admin only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Expense UUID')],
        responses: {
          200: {
            description: 'Expense deleted with updated company summary',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Expense deleted successfully' },
                    summary: { $ref: '#/components/schemas/CompanyAccountsSummary' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin only)'),
          404: errorRef('Expense not found'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Sessions & Attendance
    // =========================================================================
    '/api/v1/sessions': {
      get: {
        tags: ['Sessions'],
        summary: 'List sessions with summary KPIs (admin: all, mentor: own cohorts)',
        security: secured,
        parameters: [
          { name: 'cohortId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search in title and titleAr' },
        ],
        responses: {
          200: {
            description: 'Sessions overview and list',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    summary: {
                      type: 'object',
                      properties: {
                        total: { type: 'integer', example: 10 },
                        logged: { type: 'integer', example: 7 },
                        upcoming: { type: 'integer', example: 3 },
                        avgRate: { type: 'integer', example: 88 },
                      },
                    },
                    sessions: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/SessionListItem' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid query parameters'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (admin or mentor only)'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Sessions'],
        summary: 'Create a training session (admin or assigned cohort mentor)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['cohortId', 'title', 'date'],
                properties: {
                  cohortId: { type: 'string', format: 'uuid' },
                  title: { type: 'string', example: 'React Hooks Deep Dive' },
                  titleAr: { type: 'string', example: 'تعمق في React Hooks' },
                  date: { type: 'string', format: 'date', example: '2026-12-20' },
                  recordingUrl: { type: 'string', format: 'uri', nullable: true },
                  materialsUrl: { type: 'string', format: 'uri', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Session created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    session: { $ref: '#/components/schemas/SessionListItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Cohort not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/sessions/my-sessions': {
      get: {
        tags: ['Sessions'],
        summary: 'Get logged-in student cohort sessions and personal attendance/feedback (student only)',
        security: secured,
        responses: {
          200: {
            description: 'Student sessions and personal attendance summary',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    cohort: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', format: 'uuid' },
                        name: { type: 'string' },
                        nameAr: { type: 'string' },
                      },
                    },
                    mentor: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', format: 'uuid' },
                        name: { type: 'string' },
                        nameAr: { type: 'string' },
                      },
                    },
                    summary: {
                      type: 'object',
                      properties: {
                        rate: { type: 'integer', example: 100 },
                        present: { type: 'integer', example: 2 },
                        late: { type: 'integer', example: 0 },
                        excused: { type: 'integer', example: 0 },
                        absent: { type: 'integer', example: 0 },
                        logged: { type: 'integer', example: 2 },
                      },
                    },
                    sessions: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string', format: 'uuid' },
                          title: { type: 'string' },
                          titleAr: { type: 'string' },
                          date: { type: 'string', format: 'date' },
                          recordingUrl: { type: 'string', nullable: true },
                          materialsUrl: { type: 'string', nullable: true },
                          myAttendance: {
                            type: 'object',
                            nullable: true,
                            properties: {
                              status: { type: 'string', enum: ['present', 'late', 'excused', 'absent'] },
                              feedback: { type: 'string', nullable: true },
                              rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (student only)'),
          404: errorRef('Enrollment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/sessions/{id}': {
      get: {
        tags: ['Sessions'],
        summary: 'Get session details and active student roster with attendance (admin or cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Session UUID')],
        responses: {
          200: {
            description: 'Session details and non-dropped student roster',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    session: { $ref: '#/components/schemas/SessionListItem' },
                    roster: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/SessionRosterItem' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid UUID'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Session not found'),
          500: errorRef('Internal server error'),
        },
      },
      patch: {
        tags: ['Sessions'],
        summary: 'Update session details (admin or cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Session UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  titleAr: { type: 'string' },
                  date: { type: 'string', format: 'date' },
                  recordingUrl: { type: 'string', format: 'uri', nullable: true },
                  materialsUrl: { type: 'string', format: 'uri', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Session updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    session: { $ref: '#/components/schemas/SessionListItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error or empty PATCH'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Session not found'),
          500: errorRef('Internal server error'),
        },
      },
      delete: {
        tags: ['Sessions'],
        summary: 'Delete session and cascade attendance records (admin or cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Session UUID')],
        responses: {
          200: {
            description: 'Session deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Session deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Session not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/sessions/{id}/attendance': {
      put: {
        tags: ['Sessions'],
        summary: 'Bulk upsert session attendance and feedback inside a transaction (admin or cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Session UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['records'],
                properties: {
                  records: {
                    type: 'array',
                    minItems: 1,
                    items: {
                      type: 'object',
                      required: ['studentId', 'status'],
                      properties: {
                        studentId: { type: 'string', format: 'uuid' },
                        status: { type: 'string', enum: ['present', 'late', 'excused', 'absent'] },
                        feedback: { type: 'string', nullable: true },
                        rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Attendance records upserted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    sessionId: { type: 'string', format: 'uuid' },
                    attendance: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/AttendanceRecord' },
                    },
                    presentOrLateCount: { type: 'integer', example: 10 },
                    attendanceCount: { type: 'integer', example: 12 },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error or student not enrolled in cohort'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Session not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/sessions/{id}/join': {
      post: {
        tags: ['Sessions'],
        summary: 'Join a session link and automatically mark student attendance as present on session day (student only)',
        description:
          'Returns the session join URL (`recordingUrl`). If today (UTC `YYYY-MM-DD`) matches `session.date` and no attendance record exists yet for this student in the session, creates a `present` record without overwriting any existing mentor-recorded status/feedback.',
        security: secured,
        parameters: [uuidPathParam('id', 'Session UUID')],
        responses: {
          200: {
            description: 'Join URL returned with attendance marking result',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    joinUrl: { type: 'string', format: 'uri', example: 'https://meet.google.com/abc-defg-hij' },
                    attendanceMarked: { type: 'boolean', example: true },
                    reason: {
                      type: 'string',
                      enum: ['NOT_SESSION_DAY', 'ALREADY_RECORDED'],
                      nullable: true,
                      example: null,
                    },
                    attendance: {
                      type: 'object',
                      nullable: true,
                      properties: {
                        status: { type: 'string', enum: ['present', 'late', 'excused', 'absent'] },
                        feedback: { type: 'string', nullable: true },
                        rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true },
                      },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error (invalid UUID) or session link is not available yet (SESSION_LINK_NOT_AVAILABLE)'),
          401: errorRef('Unauthorized or token expired'),
          403: errorRef('Forbidden (non-student, not enrolled in cohort, or enrollment is dropped)'),
          404: errorRef('Session not found'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Tasks
    // =========================================================================
    '/api/v1/tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List Kanban tasks scoped by role (admin: all, mentor: own cohorts, student: own cohort)',
        security: secured,
        parameters: [
          {
            name: 'cohortId',
            in: 'query',
            required: false,
            schema: { type: 'string', format: 'uuid' },
            description: 'Filter tasks by cohort UUID',
          },
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'] },
            description: 'Filter tasks by Kanban column status',
          },
          {
            name: 'search',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Case-insensitive search across task title, code, and labels',
          },
          {
            name: 'myTasksOnly',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['true', 'false'] },
            description: 'When "true", return only tasks assigned to the authenticated user',
          },
        ],
        responses: {
          200: {
            description: 'List of tasks with assignees and comments',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    tasks: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/TaskItem' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid query parameters'),
          401: errorRef('Unauthorized'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Tasks'],
        summary: 'Create a Kanban task with auto-generated code (admin or assigned cohort mentor)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['cohortId', 'title', 'dueDate'],
                properties: {
                  cohortId: { type: 'string', format: 'uuid' },
                  title: { type: 'string', example: 'Build Responsive Navbar Component' },
                  description: { type: 'string', example: 'Implement mobile drawer and keyboard navigation.' },
                  status: {
                    type: 'string',
                    enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'],
                    default: 'todo',
                  },
                  priority: { type: 'string', enum: ['low', 'medium', 'high'], default: 'medium' },
                  labels: { type: 'array', items: { type: 'string' }, example: ['frontend', 'ui'] },
                  assigneeIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                  dueDate: { type: 'string', format: 'date', example: '2026-12-25' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Task created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error or assignee not enrolled in cohort'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Cohort not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}': {
      get: {
        tags: ['Tasks'],
        summary: 'Get full task details with assignees and chronologically ordered comments',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        responses: {
          200: {
            description: 'Task details',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid UUID'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
      patch: {
        tags: ['Tasks'],
        summary: 'Update task metadata, labels, or assignees (admin or assigned cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                  dueDate: { type: 'string', format: 'date' },
                  labels: { type: 'array', items: { type: 'string' } },
                  assigneeIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Task updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error, empty PATCH, or assignee not enrolled in cohort'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
      delete: {
        tags: ['Tasks'],
        summary: 'Delete a task and cascade assignees and comments (admin or assigned cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        responses: {
          200: {
            description: 'Task deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Task deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/move': {
      patch: {
        tags: ['Tasks'],
        summary: 'Move a task card to another Kanban status column (students: assigned tasks only, cannot move to done)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'],
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Task status updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (student not assigned or attempted move to done)'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/submission': {
      patch: {
        tags: ['Tasks'],
        summary: 'Update task submission URL and optionally submit for review (admin, cohort mentor, or assigned student)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['submissionUrl'],
                properties: {
                  submissionUrl: {
                    type: 'string',
                    nullable: true,
                    example: 'https://github.com/codiz/navbar-pr-12',
                    description: 'Valid URL, or empty string / null to clear',
                  },
                  submitForReview: { type: 'boolean', default: false },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Task submission updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/review': {
      post: {
        tags: ['Tasks'],
        summary: 'Approve a task or request changes inside a transaction (admin or assigned cohort mentor)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['decision'],
                properties: {
                  decision: { type: 'string', enum: ['approved', 'changes_requested'] },
                  note: { type: 'string', example: 'Please fix mobile padding on small viewports.' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Review decision recorded and task updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    task: { $ref: '#/components/schemas/TaskItem' },
                    comment: { $ref: '#/components/schemas/TaskComment' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/comments': {
      post: {
        tags: ['Tasks'],
        summary: 'Add a comment to a task within cohort scope (admin, mentor, or student)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['body'],
                properties: {
                  body: { type: 'string', example: 'Pushed the responsive fixes to the PR.' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Comment created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    comment: { $ref: '#/components/schemas/TaskComment' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/my-submission': {
      patch: {
        tags: ['Tasks'],
        summary: 'Update authenticated student personal submission (student assigned to task only)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: {
                    type: 'string',
                    enum: ['backlog', 'todo', 'in_progress', 'in_review'],
                    description: 'Students cannot set status to done (returns 403 FORBIDDEN)',
                  },
                  submissionUrl: {
                    type: 'string',
                    format: 'uri',
                    nullable: true,
                    example: 'https://github.com/codiz/my-pr',
                  },
                  submitForReview: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Student submission updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    submission: { $ref: '#/components/schemas/TaskSubmission' },
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden (not assigned, not student, or attempted status=done)'),
          404: errorRef('Task or submission not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/submissions/{studentId}/review': {
      post: {
        tags: ['Tasks'],
        summary: 'Review an individual student submission (admin or assigned cohort mentor)',
        security: secured,
        parameters: [
          uuidPathParam('id', 'Task UUID'),
          uuidPathParam('studentId', 'Student UUID'),
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['decision'],
                properties: {
                  decision: { type: 'string', enum: ['approved', 'changes_requested'] },
                  note: { type: 'string', example: 'Great work! Clean implementation.' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Student submission reviewed',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    submission: { $ref: '#/components/schemas/TaskSubmission' },
                    task: { $ref: '#/components/schemas/TaskItem' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task or student submission not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/attachments': {
      post: {
        tags: ['Tasks'],
        summary: 'Upload a file attachment to a task (admin, mentor, or student assigned/in same cohort)',
        security: secured,
        parameters: [uuidPathParam('id', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'Allowed types: PNG, JPEG, WebP, PDF, ZIP, TXT, DOC, DOCX, XLS, XLSX. Max size: 10 MB.',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Attachment uploaded',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    attachment: { $ref: '#/components/schemas/TaskAttachment' },
                  },
                },
              },
            },
          },
          400: errorRef('Missing file, invalid file type, or file exceeds 10 MB'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/tasks/{id}/attachments/{attachmentId}': {
      delete: {
        tags: ['Tasks'],
        summary: 'Delete a task attachment from storage and DB (admin, cohort mentor, or uploader)',
        security: secured,
        parameters: [
          uuidPathParam('id', 'Task UUID'),
          uuidPathParam('attachmentId', 'Attachment UUID'),
        ],
        responses: {
          200: {
            description: 'Attachment deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Attachment deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid UUID'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Task or attachment not found'),
          500: errorRef('Internal server error'),
        },
      },
    },

    // =========================================================================
    // Announcements
    // =========================================================================
    '/api/v1/announcements': {
      get: {
        tags: ['Announcements'],
        summary: 'List announcements scoped by role (newest first)',
        security: secured,
        parameters: [
          {
            name: 'cohortId',
            in: 'query',
            required: false,
            schema: { type: 'string', format: 'uuid' },
            description: 'Optional cohort UUID filter (still constrained by role scope)',
          },
        ],
        responses: {
          200: {
            description: 'List of announcements',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    announcements: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Announcement' },
                    },
                  },
                },
              },
            },
          },
          400: errorRef('Invalid query parameters'),
          401: errorRef('Unauthorized'),
          500: errorRef('Internal server error'),
        },
      },
      post: {
        tags: ['Announcements'],
        summary: 'Create a cohort-specific or global announcement (admin or mentor)',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'body'],
                properties: {
                  cohortId: {
                    oneOf: [
                      { type: 'string', format: 'uuid' },
                      { type: 'string', enum: ['all'] },
                    ],
                    nullable: true,
                    description: 'Target cohort UUID, or "all" / null for all cohorts',
                  },
                  title: { type: 'string', example: 'Demo Day Schedule Updated' },
                  body: { type: 'string', example: 'Final project presentations start Saturday at 7 PM.' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Announcement created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    announcement: { $ref: '#/components/schemas/Announcement' },
                  },
                },
              },
            },
          },
          400: errorRef('Validation error'),
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Cohort not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
    '/api/v1/announcements/{id}': {
      delete: {
        tags: ['Announcements'],
        summary: 'Delete an announcement (admin or the mentor who authored it)',
        security: secured,
        parameters: [uuidPathParam('id', 'Announcement UUID')],
        responses: {
          200: {
            description: 'Announcement deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string', example: 'Announcement deleted successfully' },
                    id: { type: 'string', format: 'uuid' },
                  },
                },
              },
            },
          },
          401: errorRef('Unauthorized'),
          403: errorRef('Forbidden'),
          404: errorRef('Announcement not found'),
          500: errorRef('Internal server error'),
        },
      },
    },
  },
};
