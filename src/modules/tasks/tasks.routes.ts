import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { taskAttachmentUpload } from '../../services/storage';
import { idParamSchema } from '../training/training.helpers';
import * as controller from './tasks.controller';
import {
  createTaskCommentSchema,
  createTaskSchema,
  listTasksQuerySchema,
  moveTaskSchema,
  reviewTaskSchema,
  taskAttachmentParamsSchema,
  taskSubmissionParamsSchema,
  updateMySubmissionSchema,
  updateSubmissionSchema,
  updateTaskSchema,
} from './tasks.schemas';

export const tasksRouter = Router();

tasksRouter.get(
  '/',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ query: listTasksQuerySchema }),
  controller.list
);

tasksRouter.get(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ params: idParamSchema }),
  controller.detail
);

tasksRouter.post(
  '/',
  authenticate,
  requireRole('admin', 'mentor'),
  validateBody(createTaskSchema),
  controller.create
);

tasksRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema, body: updateTaskSchema }),
  controller.update
);

tasksRouter.patch(
  '/:id/move',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ params: idParamSchema, body: moveTaskSchema }),
  controller.move
);

tasksRouter.patch(
  '/:id/submission',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ params: idParamSchema, body: updateSubmissionSchema }),
  controller.submission
);

tasksRouter.post(
  '/:id/review',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema, body: reviewTaskSchema }),
  controller.review
);

tasksRouter.patch(
  '/:id/my-submission',
  authenticate,
  requireRole('student'),
  validate({ params: idParamSchema, body: updateMySubmissionSchema }),
  controller.mySubmission
);

tasksRouter.post(
  '/:id/submissions/:studentId/review',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: taskSubmissionParamsSchema, body: reviewTaskSchema }),
  controller.reviewSubmission
);

tasksRouter.post(
  '/:id/comments',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ params: idParamSchema, body: createTaskCommentSchema }),
  controller.addComment
);

tasksRouter.post(
  '/:id/attachments',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ params: idParamSchema }),
  taskAttachmentUpload.single('file'),
  controller.uploadAttachment
);

tasksRouter.delete(
  '/:id/attachments/:attachmentId',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ params: taskAttachmentParamsSchema }),
  controller.removeAttachment
);

tasksRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema }),
  controller.remove
);
