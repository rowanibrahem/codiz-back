import { taskAttachments, taskComments, taskSubmissions, tasks, users } from '../../db/schema';
import { resolveFileUrl } from '../../services/storage';
import { UserRole } from '../../types/auth';

type TaskRow = typeof tasks.$inferSelect;
type TaskCommentRow = typeof taskComments.$inferSelect;
type TaskAttachmentRow = typeof taskAttachments.$inferSelect;
type TaskSubmissionRow = typeof taskSubmissions.$inferSelect;
type UserRow = typeof users.$inferSelect;

export type TaskStatus = TaskRow['status'];
export type TaskPriority = TaskRow['priority'];
export type ReviewDecision = NonNullable<TaskCommentRow['isReviewDecision']>;

export interface SerializedTaskAssignee {
  id: string;
  name: string;
  nameAr: string;
  avatarInitials: string;
}

export interface SerializedTaskComment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: UserRole;
  body: string;
  isReviewDecision: ReviewDecision | null;
  createdAt: string;
}

export interface SerializedTaskAttachment {
  id: string;
  taskId: string;
  uploadedBy: string;
  studentId: string | null;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface SerializedTaskSubmission {
  id: string;
  taskId: string;
  studentId: string;
  student: SerializedTaskAssignee;
  status: TaskStatus;
  submissionUrl: string | null;
  needsChanges: boolean;
  reviewNote: string | null;
  reviewedBy: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  attachments: SerializedTaskAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface SerializedSubmissionSummary {
  total: number;
  submitted: number;
  inReview: number;
  done: number;
}

export interface SerializedTaskItem {
  id: string;
  code: string;
  cohortId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  labels: string[];
  createdBy: string;
  dueDate: string;
  submissionUrl: string | null;
  needsChanges: boolean;
  assigneeIds: string[];
  assignees: SerializedTaskAssignee[];
  commentsCount: number;
  comments: SerializedTaskComment[];
  attachments: SerializedTaskAttachment[];
  submissionSummary: SerializedSubmissionSummary;
  mySubmission: SerializedTaskSubmission | null;
  submissions: SerializedTaskSubmission[];
  createdAt: string;
  updatedAt: string;
}

export function serializeTaskAssignee(user: Pick<UserRow, 'id' | 'name' | 'nameAr' | 'avatarInitials'>): SerializedTaskAssignee {
  return {
    id: user.id,
    name: user.name,
    nameAr: user.nameAr,
    avatarInitials: user.avatarInitials,
  };
}

export function serializeTaskComment(input: {
  comment: TaskCommentRow;
  author: Pick<UserRow, 'id' | 'name' | 'nameAr' | 'role'>;
}): SerializedTaskComment {
  return {
    id: input.comment.id,
    taskId: input.comment.taskId,
    authorId: input.comment.authorId,
    authorName: input.author.name,
    authorNameAr: input.author.nameAr,
    authorRole: input.author.role,
    body: input.comment.body,
    isReviewDecision: input.comment.isReviewDecision ?? null,
    createdAt: input.comment.createdAt.toISOString(),
  };
}

export async function serializeTaskAttachmentWithUrl(
  attachment: TaskAttachmentRow
): Promise<SerializedTaskAttachment> {
  const resolvedUrl = await resolveFileUrl(attachment.fileUrl);
  return {
    id: attachment.id,
    taskId: attachment.taskId,
    uploadedBy: attachment.uploadedBy,
    studentId: attachment.studentId ?? null,
    fileName: attachment.fileName,
    fileUrl: resolvedUrl ?? attachment.fileUrl,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    createdAt: attachment.createdAt.toISOString(),
  };
}

export function serializeTaskSubmission(input: {
  submission: TaskSubmissionRow;
  student: Pick<UserRow, 'id' | 'name' | 'nameAr' | 'avatarInitials'>;
  attachments: SerializedTaskAttachment[];
}): SerializedTaskSubmission {
  return {
    id: input.submission.id,
    taskId: input.submission.taskId,
    studentId: input.submission.studentId,
    student: serializeTaskAssignee(input.student),
    status: input.submission.status,
    submissionUrl: input.submission.submissionUrl ?? null,
    needsChanges: input.submission.needsChanges,
    reviewNote: input.submission.reviewNote ?? null,
    reviewedBy: input.submission.reviewedBy ?? null,
    submittedAt: input.submission.submittedAt ? input.submission.submittedAt.toISOString() : null,
    reviewedAt: input.submission.reviewedAt ? input.submission.reviewedAt.toISOString() : null,
    attachments: input.attachments,
    createdAt: input.submission.createdAt.toISOString(),
    updatedAt: input.submission.updatedAt.toISOString(),
  };
}

export function serializeTaskItem(input: {
  task: TaskRow;
  assignees: SerializedTaskAssignee[];
  comments: SerializedTaskComment[];
  attachments: SerializedTaskAttachment[];
  submissionSummary: SerializedSubmissionSummary;
  mySubmission: SerializedTaskSubmission | null;
  submissions: SerializedTaskSubmission[];
}): SerializedTaskItem {
  return {
    id: input.task.id,
    code: input.task.code,
    cohortId: input.task.cohortId,
    title: input.task.title,
    description: input.task.description ?? '',
    status: input.task.status,
    priority: input.task.priority,
    labels: input.task.labels ?? [],
    createdBy: input.task.createdBy,
    dueDate: input.task.dueDate,
    submissionUrl: input.task.submissionUrl ?? null,
    needsChanges: input.task.needsChanges,
    assigneeIds: input.assignees.map((a) => a.id),
    assignees: input.assignees,
    commentsCount: input.comments.length,
    comments: input.comments,
    attachments: input.attachments,
    submissionSummary: input.submissionSummary,
    mySubmission: input.mySubmission,
    submissions: input.submissions,
    createdAt: input.task.createdAt.toISOString(),
    updatedAt: input.task.updatedAt.toISOString(),
  };
}
