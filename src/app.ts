import path from 'path';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './docs/swagger';
import { announcementsRouter } from './modules/announcements/announcements.routes';
import { authRouter } from './modules/auth/auth.routes';
import { cohortsRouter } from './modules/cohorts/cohorts.routes';
import { financeRouter } from './modules/finance/finance.routes';
import { mentorsRouter } from './modules/mentors/mentors.routes';
import { sessionsRouter } from './modules/sessions/sessions.routes';
import { studentsRouter } from './modules/students/students.routes';
import { tasksRouter } from './modules/tasks/tasks.routes';
import { tracksRouter } from './modules/tracks/tracks.routes';
import { checkDatabaseConnection } from './config/db';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { listAiModels } from './services/aiGateway';
import { invokeNeonFunction } from './services/functions';
import { checkNeonAuthConnection } from './services/neonAuth';
import { sealAnnouncementsQuery } from './services/realtime';
import { checkStorageConnection } from './services/storage';

function isOriginAllowed(origin: string | undefined, configured: string): boolean {
  if (!origin || configured === '*') return true;

  const allowedList = configured
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return allowedList.some((pattern) => {
    if (pattern === '*') return true;
    if (pattern.includes('*')) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      return new RegExp(`^${escaped}$`).test(origin);
    }
    return pattern === origin;
  });
}

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin, env.CORS_ORIGIN)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.STORAGE_DRIVER === 'local') {
    app.use('/uploads', express.static(path.resolve(env.LOCAL_UPLOAD_DIR)));
  }

  const healthHandler = async (_req: Request, res: Response) => {
    try {
      const database = await checkDatabaseConnection();
      res.status(200).json({
        status: 'ok',
        service: 'codiz-back',
        environment: env.NODE_ENV,
        branch: env.NEON_BRANCH ?? null,
        timestamp: new Date().toISOString(),
        database,
      });
    } catch (error) {
      res.status(503).json({
        status: 'error',
        service: 'codiz-back',
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString(),
        database: {
          ok: false,
          message: error instanceof Error ? error.message : 'Database connection failed',
        },
      });
    }
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);
  app.get('/api/v1/health', healthHandler);

  app.get('/api/neon/status', async (_req: Request, res: Response) => {
    const [postgres, objectStorage, auth, aiGateway, functions, realtime] =
      await Promise.allSettled([
        checkDatabaseConnection(),
        checkStorageConnection(),
        checkNeonAuthConnection(),
        listAiModels(),
        invokeNeonFunction('hello'),
        sealAnnouncementsQuery(),
      ]);

    const format = <T>(result: PromiseSettledResult<T>) =>
      result.status === 'fulfilled'
        ? { status: 'ok', data: result.value }
        : {
            status: 'error',
            error: result.reason instanceof Error ? result.reason.message : String(result.reason),
          };

    res.status(200).json({
      branch: env.NEON_BRANCH ?? null,
      branchId: env.NEON_BRANCH_ID ?? null,
      services: {
        postgres: format(postgres),
        objectStorage: format(objectStorage),
        auth: format(auth),
        aiGateway: format(aiGateway),
        functions: format(functions),
        realtime: format(realtime),
      },
    });
  });

  app.post('/api/realtime/announcements/live', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cohortId = typeof req.body?.cohortId === 'string' ? req.body.cohortId : null;
      const result = await sealAnnouncementsQuery(cohortId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/tracks', tracksRouter);
  app.use('/api/v1/cohorts', cohortsRouter);
  app.use('/api/v1/mentors', mentorsRouter);
  app.use('/api/v1/students', studentsRouter);
  app.use('/api/v1/finance', financeRouter);
  app.use('/api/v1/sessions', sessionsRouter);
  app.use('/api/v1/tasks', tasksRouter);
  app.use('/api/v1/announcements', announcementsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
