import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { ListCohortsQuery } from './cohorts.schemas';
import * as cohortsService from './cohorts.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await cohortsService.listCohorts(req.user, req.query as unknown as ListCohortsQuery));
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await cohortsService.createCohort(req.body));
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await cohortsService.updateCohort(String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await cohortsService.deleteCohort(String(req.params.id)));
  } catch (error) {
    next(error);
  }
}
