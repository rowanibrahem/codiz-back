import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { enrollmentIdParamSchema } from '../training/training.helpers';
import * as controller from './students.controller';
import {
  createStudentSchema,
  listStudentsQuerySchema,
  updateStudentSchema,
} from './students.schemas';

export const studentsRouter = Router();

studentsRouter.get(
  '/',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ query: listStudentsQuerySchema }),
  controller.list
);

studentsRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateBody(createStudentSchema),
  controller.create
);

studentsRouter.get(
  '/:enrollmentId/profile',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: enrollmentIdParamSchema }),
  controller.profile
);

studentsRouter.patch(
  '/:enrollmentId',
  authenticate,
  requireRole('admin'),
  validate({ params: enrollmentIdParamSchema, body: updateStudentSchema }),
  controller.update
);

studentsRouter.delete(
  '/:enrollmentId',
  authenticate,
  requireRole('admin'),
  validate({ params: enrollmentIdParamSchema }),
  controller.remove
);
