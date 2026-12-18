import { taskComments, tasks, users } from '../../db/schema';
import { UserRole } from '../../types/auth';

type TaskRow = typeof tasks.$inferSelect;
type TaskCommentRow = typeof taskComments.$inferSelect;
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

export function serializeTaskItem(input: {
  task: TaskRow;
  assignees: SerializedTaskAssignee[];
  comments: SerializedTaskComment[];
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
    createdAt: input.task.createdAt.toISOString(),
    updatedAt: input.task.updatedAt.toISOString(),
  };
}
