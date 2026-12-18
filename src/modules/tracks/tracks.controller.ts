import { NextFunction, Request, Response } from 'express';
import * as tracksService from './tracks.service';

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await tracksService.listTracks());
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await tracksService.createTrack(req.body));
  } catch (error) {
    next(error);
  }
}
