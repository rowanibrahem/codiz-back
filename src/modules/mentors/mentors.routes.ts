import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { idParamSchema } from '../training/training.helpers';
import * as controller from './mentors.controller';
import { createMentorSchema, updateMentorSchema } from './mentors.schemas';

export const mentorsRouter = Router();

mentorsRouter.get('/', authenticate, requireRole('admin', 'mentor'), controller.list);

mentorsRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateBody(createMentorSchema),
  controller.create
);

mentorsRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateMentorSchema }),
  controller.update
);

mentorsRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  controller.remove
);
