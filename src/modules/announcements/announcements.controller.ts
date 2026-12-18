import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { ListAnnouncementsQuery } from './announcements.schemas';
import * as announcementsService from './announcements.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await announcementsService.listAnnouncements(
          req.user,
          req.query as unknown as ListAnnouncementsQuery
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(201)
      .json(await announcementsService.createAnnouncement(req.user, req.body));
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await announcementsService.deleteAnnouncement(req.user, String(req.params.id))
      );
  } catch (error) {
    next(error);
  }
}
