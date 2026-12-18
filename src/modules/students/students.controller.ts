import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { ListStudentsQuery } from './students.schemas';
import * as studentsService from './students.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await studentsService.listStudents(req.user, req.query as unknown as ListStudentsQuery));
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await studentsService.createStudent(req.body));
  } catch (error) {
    next(error);
  }
}

export async function profile(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await studentsService.getStudentProfile(req.user, String(req.params.enrollmentId)));
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(await studentsService.updateStudent(String(req.params.enrollmentId), req.body));
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    res
      .status(200)
      .json(await studentsService.deleteStudentEnrollment(String(req.params.enrollmentId)));
  } catch (error) {
    next(error);
  }
}
