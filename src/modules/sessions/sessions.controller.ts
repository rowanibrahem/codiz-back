import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { ListSessionsQuery } from './sessions.schemas';
import * as sessionsService from './sessions.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await sessionsService.listSessions(
          req.user,
          req.query as unknown as ListSessionsQuery
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function mySessions(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(200).json(await sessionsService.getStudentMySessions(req.user));
  } catch (error) {
    next(error);
  }
}

export async function detail(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await sessionsService.getSessionDetail(req.user, String(req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(201).json(await sessionsService.createSession(req.user, req.body));
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await sessionsService.updateSession(req.user, String(req.params.id), req.body)
      );
  } catch (error) {
    next(error);
  }
}

export async function upsertAttendance(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await sessionsService.upsertSessionAttendance(
          req.user,
          String(req.params.id),
          req.body
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function join(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await sessionsService.joinSession(req.user, String(req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await sessionsService.deleteSession(req.user, String(req.params.id)));
  } catch (error) {
    next(error);
  }
}
