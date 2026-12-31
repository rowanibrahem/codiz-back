import { z } from 'zod';
import { isoDateSchema } from '../training/training.helpers';

export const taskStatusSchema = z.enum([
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'done',
]);

export const taskPrioritySchema = z.enum(['low', 'medium', 'high']);

export const reviewDecisionSchema = z.enum(['approved', 'changes_requested']);

function normalizeLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of labels) {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function deduplicateIds(ids: string[]): string[] {
  return Array.from(new Set(ids));
}

const labelsArraySchema = z
  .array(z.string().max(60, 'Label is too long'))
  .max(20, 'Too many labels')
  .transform(normalizeLabels);

const assigneeIdsArraySchema = z
  .array(z.string().uuid('Invalid studentId in assigneeIds'))
  .transform(deduplicateIds);

const submissionUrlSchema = z.preprocess(
  (val) => {
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return val;
  },
  z.string().url('Invalid submission URL format').nullable()
);

const booleanQuerySchema = z.preprocess((val) => {
  if (val === undefined || val === '') return undefined;
  if (val === true || val === 'true') return true;
  if (val === false || val === 'false') return false;
  return val;
}, z.boolean().optional());

export const listTasksQuerySchema = z.object({
  cohortId: z.string().uuid('Invalid cohortId').optional(),
  status: taskStatusSchema.optional(),
  search: z.string().trim().min(1).optional(),
  myTasksOnly: booleanQuerySchema,
});

export const createTaskSchema = z.object({
  cohortId: z.string().uuid('Invalid cohortId'),
  title: z.string().trim().min(1, 'Task title is required').max(255),
  description: z.string().trim().max(5000).optional().default(''),
  status: taskStatusSchema.optional().default('todo'),
  priority: taskPrioritySchema.optional().default('medium'),
  labels: labelsArraySchema.optional().default([]),
  assigneeIds: assigneeIdsArraySchema.optional().default([]),
  dueDate: isoDateSchema,
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1, 'Task title cannot be empty').max(255).optional(),
    description: z.string().trim().max(5000).optional(),
    priority: taskPrioritySchema.optional(),
    dueDate: isoDateSchema.optional(),
    labels: labelsArraySchema.optional(),
    assigneeIds: assigneeIdsArraySchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const moveTaskSchema = z.object({
  status: taskStatusSchema,
});

export const updateSubmissionSchema = z.object({
  submissionUrl: submissionUrlSchema,
  submitForReview: z.boolean().optional().default(false),
});

export const reviewTaskSchema = z.object({
  decision: reviewDecisionSchema,
  note: z
    .string()
    .trim()
    .max(2000, 'Review note is too long')
    .optional(),
});

export const createTaskCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment body is required').max(2000),
});

export const taskAttachmentParamsSchema = z.object({
  id: z.string().uuid('Invalid task ID UUID parameter'),
  attachmentId: z.string().uuid('Invalid attachment ID UUID parameter'),
});

export const taskSubmissionParamsSchema = z.object({
  id: z.string().uuid('Invalid task ID UUID parameter'),
  studentId: z.string().uuid('Invalid student ID UUID parameter'),
});

export const updateMySubmissionSchema = z
  .object({
    status: taskStatusSchema.optional(),
    submissionUrl: submissionUrlSchema.optional(),
    submitForReview: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for submission update',
  });

export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type UpdateSubmissionInput = z.infer<typeof updateSubmissionSchema>;
export type UpdateMySubmissionInput = z.infer<typeof updateMySubmissionSchema>;
export type ReviewTaskInput = z.infer<typeof reviewTaskSchema>;
export type CreateTaskCommentInput = z.infer<typeof createTaskCommentSchema>;
