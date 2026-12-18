import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validateBody } from '../../middleware/validate';
import * as controller from './tracks.controller';
import { createTrackSchema } from './tracks.schemas';

export const tracksRouter = Router();

tracksRouter.get('/', authenticate, requireRole('admin', 'mentor', 'student'), controller.list);
tracksRouter.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateBody(createTrackSchema),
  controller.create
);
