import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: '.env.local' });
dotenv.config();

const envSchema = z.object({
  // Server & CORS
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().optional(),
  CORS_ORIGIN: z.string().optional(),

  // Neon Postgres
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DATABASE_URL_UNPOOLED: z.string().optional(),

  // Neon Branch
  NEON_BRANCH: z.string().optional(),
  NEON_BRANCH_ID: z.string().optional(),

  // Neon Auth
  NEON_AUTH_BASE_URL: z.string().url().optional(),
  NEON_AUTH_JWKS_URL: z.string().url().optional(),

  // Neon Functions
  NEON_FUNCTION_HOST_SUFFIX: z.string().optional(),

  // Neon Object Storage (AWS S3-compatible)
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_ENDPOINT_URL_S3: z.string().url().optional(),
  AWS_REGION: z.string().default('eu-central-1'),

  // Neon AI Gateway
  NEON_AI_GATEWAY_TOKEN: z.string().optional(),
  NEON_AI_GATEWAY_BASE_URL: z.string().url().optional(),

  // Neon Realtime
  NEON_REALTIME_URL: z.string().optional(),
  NEON_REALTIME_SECRET: z.string().optional(),

  // App JWT (Access & Refresh)
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .optional(),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16, 'JWT_ACCESS_SECRET must be at least 16 characters')
    .optional(),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, 'JWT_REFRESH_SECRET must be at least 16 characters')
    .optional(),
  JWT_EXPIRES_IN: z.string().optional(),
  JWT_ACCESS_EXPIRES_IN: z.string().optional(),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // Storage config
  STORAGE_DRIVER: z.enum(['local', 's3']).optional(),
  LOCAL_UPLOAD_DIR: z.string().default('./uploads'),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().default('uploads'),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_BASE_URL: z.string().optional(),

  // Initial Admin Seed
  SEED_ADMIN_EMAIL: z.string().email().default('admin@codiz.dev'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('Admin@123456'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed. Check your .env.local / .env file.');
}

const data = parsed.data;
const resolvedS3Endpoint = data.AWS_ENDPOINT_URL_S3 || data.S3_ENDPOINT;
const resolvedS3AccessKey = data.AWS_ACCESS_KEY_ID || data.S3_ACCESS_KEY_ID;
const resolvedS3SecretKey = data.AWS_SECRET_ACCESS_KEY || data.S3_SECRET_ACCESS_KEY;
const resolvedS3Region = data.AWS_REGION || data.S3_REGION || 'eu-central-1';
const resolvedStorageDriver =
  data.STORAGE_DRIVER ?? (resolvedS3Endpoint && resolvedS3AccessKey ? 's3' : 'local');

const resolvedCorsOrigin =
  (data.CORS_ORIGIN && data.CORS_ORIGIN.trim()) ||
  (data.FRONTEND_URL && data.FRONTEND_URL.trim()) ||
  '*';

const resolvedJwtAccessSecret =
  data.JWT_ACCESS_SECRET ||
  data.JWT_SECRET ||
  'codiz-dev-jwt-secret-change-in-production-32chars';

const resolvedJwtRefreshSecret =
  data.JWT_REFRESH_SECRET ||
  'codiz-dev-refresh-secret-change-in-production-32chars';

const resolvedJwtAccessExpiresIn =
  data.JWT_ACCESS_EXPIRES_IN || data.JWT_EXPIRES_IN || '15m';

export const env = {
  ...data,
  CORS_ORIGIN: resolvedCorsOrigin,
  FRONTEND_URL: data.FRONTEND_URL || 'http://localhost:3000',
  JWT_SECRET: resolvedJwtAccessSecret,
  JWT_ACCESS_SECRET: resolvedJwtAccessSecret,
  JWT_REFRESH_SECRET: resolvedJwtRefreshSecret,
  JWT_EXPIRES_IN: resolvedJwtAccessExpiresIn,
  JWT_ACCESS_EXPIRES_IN: resolvedJwtAccessExpiresIn,
  STORAGE_DRIVER: resolvedStorageDriver,
  S3_ENDPOINT: resolvedS3Endpoint,
  S3_ACCESS_KEY_ID: resolvedS3AccessKey,
  S3_SECRET_ACCESS_KEY: resolvedS3SecretKey,
  S3_REGION: resolvedS3Region,
};
