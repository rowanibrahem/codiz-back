import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { idParamSchema } from '../training/training.helpers';
import * as controller from './cohorts.controller';
import {
  createCohortSchema,
  listCohortsQuerySchema,
  updateCohortSchema,
} from './cohorts.schemas';

export const cohortsRouter = Router();

cohortsRouter.get(
  '/',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ query: listCohortsQuerySchema }),
  controller.list
);

cohortsRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateBody(createCohortSchema),
  controller.create
);

cohortsRouter.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateCohortSchema }),
  controller.update
);

cohortsRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  controller.remove
);
