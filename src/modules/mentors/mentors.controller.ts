import { NextFunction, Request, Response } from 'express';
import * as mentorsService from './mentors.service';

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await mentorsService.listMentors());
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await mentorsService.createMentor(req.body));
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await mentorsService.updateMentor(String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await mentorsService.deleteMentor(String(req.params.id)));
  } catch (error) {
    next(error);
  }
}
