import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { ListTasksQuery } from './tasks.schemas';
import * as tasksService from './tasks.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await tasksService.listTasks(req.user, req.query as unknown as ListTasksQuery));
  } catch (error) {
    next(error);
  }
}

export async function detail(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(200).json(await tasksService.getTaskDetail(req.user, String(req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(201).json(await tasksService.createTask(req.user, req.body));
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await tasksService.updateTask(req.user, String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function move(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await tasksService.moveTask(req.user, String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function submission(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await tasksService.updateTaskSubmission(req.user, String(req.params.id), req.body)
      );
  } catch (error) {
    next(error);
  }
}

export async function review(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await tasksService.reviewTask(req.user, String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function mySubmission(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(await tasksService.updateMySubmission(req.user, String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function reviewSubmission(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await tasksService.reviewStudentSubmission(
          req.user,
          String(req.params.id),
          String(req.params.studentId),
          req.body
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function addComment(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(201)
      .json(await tasksService.addTaskComment(req.user, String(req.params.id), req.body));
  } catch (error) {
    next(error);
  }
}

export async function uploadAttachment(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(201)
      .json(await tasksService.uploadTaskAttachment(req.user, String(req.params.id), req.file));
  } catch (error) {
    next(error);
  }
}

export async function removeAttachment(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res
      .status(200)
      .json(
        await tasksService.deleteTaskAttachment(
          req.user,
          String(req.params.id),
          String(req.params.attachmentId)
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    res.status(200).json(await tasksService.deleteTask(req.user, String(req.params.id)));
  } catch (error) {
    next(error);
  }
}
