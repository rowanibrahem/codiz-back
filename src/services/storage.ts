import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export interface UploadFileInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder?: string;
}

export interface StoredFileResult {
  key: string;
  url: string;
  storedRef: string;
  originalName: string;
  mimeType: string;
  size: number;
}

const ALLOWED_RECEIPT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const ALLOWED_TASK_ATTACHMENT_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'application/zip',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export const receiptUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_RECEIPT_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          400,
          'Only JPEG, PNG, WebP images and PDF files are allowed',
          'INVALID_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export const taskAttachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TASK_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          400,
          'Only PNG, JPEG, WebP images, PDF, ZIP, TXT, DOC, DOCX, XLS, and XLSX files are allowed',
          'INVALID_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

function createS3Client(): S3Client {
  if (!env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    throw new AppError(
      500,
      'S3 credentials are missing. Configure AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.',
      'STORAGE_CONFIG_ERROR'
    );
  }

  return new S3Client({
    region: env.S3_REGION,
    ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT, forcePathStyle: true } : {}),
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });
}

function buildObjectKey(originalName: string, folder = 'receipts'): string {
  const ext = path.extname(originalName).toLowerCase();
  const safeBase = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 40);
  const uniqueId = crypto.randomUUID();
  return `${folder}/${Date.now()}-${uniqueId}-${safeBase}${ext}`;
}

export async function uploadFile(input: UploadFileInput): Promise<StoredFileResult> {
  const key = buildObjectKey(input.originalName, input.folder ?? 'receipts');

  if (env.STORAGE_DRIVER === 's3') {
    const s3 = createS3Client();
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: input.buffer,
        ContentType: input.mimeType,
      })
    );

    const url = env.S3_PUBLIC_BASE_URL
      ? `${env.S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`
      : await getSignedDownloadUrl(key);

    return {
      key,
      url,
      storedRef: env.S3_PUBLIC_BASE_URL ? url : key,
      originalName: input.originalName,
      mimeType: input.mimeType,
      size: input.buffer.length,
    };
  }

  const baseDir = path.resolve(env.LOCAL_UPLOAD_DIR);
  const targetPath = path.join(baseDir, key);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, input.buffer);

  return {
    key,
    url: `/uploads/${key}`,
    storedRef: `/uploads/${key}`,
    originalName: input.originalName,
    mimeType: input.mimeType,
    size: input.buffer.length,
  };
}

/**
 * Resolve a stored receipt reference into a usable URL.
 * Stored S3 object keys (e.g. `receipts/...`) are signed on demand so links never expire.
 */
export async function resolveFileUrl(storedValue: string | null): Promise<string | null> {
  if (!storedValue) return null;

  if (
    storedValue.startsWith('http://') ||
    storedValue.startsWith('https://') ||
    storedValue.startsWith('/uploads/')
  ) {
    return storedValue;
  }

  if (env.STORAGE_DRIVER === 's3') {
    if (env.S3_PUBLIC_BASE_URL) {
      return `${env.S3_PUBLIC_BASE_URL.replace(/\/$/, '')}/${storedValue}`;
    }
    return getSignedDownloadUrl(storedValue);
  }

  return `/uploads/${storedValue}`;
}

export async function getSignedDownloadUrl(key: string, expiresInSeconds = 3600): Promise<string> {
  if (env.STORAGE_DRIVER === 'local') {
    return `/uploads/${key}`;
  }

  const s3 = createS3Client();
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
  });
  return getSignedUrl(s3, command, { expiresIn: expiresInSeconds });
}

export async function deleteFile(key: string): Promise<void> {
  if (env.STORAGE_DRIVER === 's3') {
    const s3 = createS3Client();
    await s3.send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
      })
    );
    return;
  }

  const baseDir = path.resolve(env.LOCAL_UPLOAD_DIR);
  const targetPath = path.join(baseDir, key);
  await fs.rm(targetPath, { force: true });
}

export async function checkStorageConnection(): Promise<{
  ok: boolean;
  driver: string;
  bucket: string;
  objectCount: number;
}> {
  if (env.STORAGE_DRIVER === 'local') {
    await fs.mkdir(path.resolve(env.LOCAL_UPLOAD_DIR), { recursive: true });
    return {
      ok: true,
      driver: 'local',
      bucket: env.LOCAL_UPLOAD_DIR,
      objectCount: 0,
    };
  }

  const s3 = createS3Client();
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: env.S3_BUCKET,
      MaxKeys: 5,
    })
  );

  return {
    ok: true,
    driver: 's3',
    bucket: env.S3_BUCKET,
    objectCount: res.KeyCount ?? 0,
  };
}
