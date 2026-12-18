import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validateBody } from '../../middleware/validate';
import * as controller from './auth.controller';
import { changePasswordSchema, loginSchema, refreshTokenSchema } from './auth.schemas';

export const authRouter = Router();

const anyRole = requireRole('admin', 'mentor', 'student');

authRouter.post('/login', validateBody(loginSchema), controller.login);
authRouter.post('/refresh', validateBody(refreshTokenSchema), controller.refresh);
authRouter.get('/me', authenticate, anyRole, controller.me);
authRouter.post(
  '/change-password',
  authenticate,
  anyRole,
  validateBody(changePasswordSchema),
  controller.changePassword
);
authRouter.post('/logout', authenticate, anyRole, controller.logout);
