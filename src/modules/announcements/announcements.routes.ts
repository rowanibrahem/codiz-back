import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate, validateBody } from '../../middleware/validate';
import { idParamSchema } from '../training/training.helpers';
import * as controller from './announcements.controller';
import {
  createAnnouncementSchema,
  listAnnouncementsQuerySchema,
} from './announcements.schemas';

export const announcementsRouter = Router();

announcementsRouter.get(
  '/',
  authenticate,
  requireRole('admin', 'mentor', 'student'),
  validate({ query: listAnnouncementsQuerySchema }),
  controller.list
);

announcementsRouter.post(
  '/',
  authenticate,
  requireRole('admin', 'mentor'),
  validateBody(createAnnouncementSchema),
  controller.create
);

announcementsRouter.delete(
  '/:id',
  authenticate,
  requireRole('admin', 'mentor'),
  validate({ params: idParamSchema }),
  controller.remove
);
