import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { idParamSchema } from '../training/training.helpers';
import * as controller from './sessions.controller';
import {
  createSessionSchema,
  listSessionsQuerySchema,
  updateSessionSchema,
  upsertAttendanceSchema,
} from './sessions.schemas';

export const sessionsRouter = Router();

sessionsRouter.get(
  '/',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ query: listSessionsQuerySchema }),
  controller.list
);

// Register /my-sessions before /:id so Express does not match it as a UUID param
sessionsRouter.get(
  '/my-sessions',
  authenticate,
  requireRole('student'),
  controller.mySessions
);

sessionsRouter.get(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema }),
  controller.detail
);

sessionsRouter.post(
  '/',
  authenticate,
  requireRole('admin', 'mentor'),
  validateBody(createSessionSchema),
  controller.create
);

sessionsRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema, body: updateSessionSchema }),
  controller.update
);

sessionsRouter.put(
  '/:id/attendance',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema, body: upsertAttendanceSchema }),
  controller.upsertAttendance
);

sessionsRouter.post(
  '/:id/join',
  authenticate,
  requireRole('student'),
  validate({ params: idParamSchema }),
  controller.join
);

sessionsRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema }),
  controller.remove
);
