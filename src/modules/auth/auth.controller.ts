import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import * as authService from './auth.service';

function requireUserId(req: Request): string {
  if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  return req.user.id;
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await authService.login(req.body.email, req.body.password));
  } catch (error) {
    next(error);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await authService.refresh(req.body.refreshToken));
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await authService.getMe(requireUserId(req)));
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { currentPassword, newPassword } = req.body;
    res
      .status(200)
      .json(await authService.changePassword(requireUserId(req), currentPassword, newPassword));
  } catch (error) {
    next(error);
  }
}

export function logout(_req: Request, res: Response) {
  res.status(200).json({ message: 'Logged out successfully' });
}
