import fs from 'fs';
import path from 'path';
import { assertS3Configured, getS3BucketName, s3 } from '../../config/s3.js';
import {
  getKeyFromUrl,
  getObjectNameFromPresignedUrl,
  getPublicObjectUrl,
  isOurBucketUrl,
} from './s3_url_utils.js';
import type {
  MulterMemoryFile,
  ObjectStreamResult,
  StorageUploadResult,
} from './storage_types.js';

function normalizeFolder(folder: string): string {
  return folder.replace(/^\/+|\/+$/g, '');
}

function buildUniqueKey(folder: string, originalname?: string): string {
  const ext = (originalname && path.extname(originalname)) || '';
  const base = originalname ? path.basename(originalname, ext) : 'file';
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const safeBase = base.replace(/[^\w.-]+/g, '_').slice(0, 120);
  return `${normalizeFolder(folder)}/${uniqueName}-${safeBase}${ext}`;
}

/**
 * Upload a partir de arquivo Multer em memória ({ buffer, originalname, mimetype }).
 */
export async function uploadToS3(
  file: MulterMemoryFile,
  folder: string,
): Promise<StorageUploadResult> {
  assertS3Configured();
  if (!file?.buffer) {
    throw new Error('Arquivo em memória (buffer) é obrigatório para uploadToS3.');
  }

  const bucket = getS3BucketName();
  const key = buildUniqueKey(folder, file.originalname);

  await s3
    .upload({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype || 'application/octet-stream',
    })
    .promise();

  const url = getPublicObjectUrl(key);
  return { key, url, objectName: key };
}

/**
 * Upload a partir de caminho no disco (fluxo com multer.diskStorage).
 */
export async function uploadFile(
  filePath: string,
  objectName?: string,
  contentType?: string,
): Promise<StorageUploadResult> {
  assertS3Configured();
  if (!filePath) {
    throw new Error('filePath é obrigatório para upload.');
  }

  const bucket = getS3BucketName();
  const finalObjectName = objectName ?? path.basename(filePath);
  const stat = await fs.promises.stat(filePath);
  const stream = fs.createReadStream(filePath);

  const params = {
    Bucket: bucket,
    Key: finalObjectName,
    Body: stream,
    ContentType: contentType || 'application/octet-stream',
    ContentLength: stat.size,
  };

  try {
    await s3.upload(params).promise();
  } finally {
    stream.destroy();
  }

  const url = getDownloadUrl(finalObjectName);
  return { key: finalObjectName, url, objectName: finalObjectName };
}

export function getDownloadUrl(objectName: string): string {
  if (!objectName) {
    throw new Error('objectName é obrigatório para gerar URL de download.');
  }
  return getPublicObjectUrl(objectName);
}

export async function deleteFromS3(fileUrl: string): Promise<void> {
  assertS3Configured();
  const key = getKeyFromUrl(fileUrl);
  if (!key) return;
  await s3.deleteObject({ Bucket: getS3BucketName(), Key: key }).promise();
}

export async function deleteFileByUrl(fileUrl: string): Promise<void> {
  await deleteFromS3(fileUrl);
}

export async function deleteFile(objectName: string): Promise<void> {
  assertS3Configured();
  if (!objectName) {
    throw new Error('objectName é obrigatório para exclusão.');
  }
  await s3.deleteObject({ Bucket: getS3BucketName(), Key: objectName }).promise();
}

function isS3NotFoundError(err: unknown): boolean {
  const e = err as { code?: string; statusCode?: number };
  return e.code === 'NotFound' || e.statusCode === 404;
}

export async function fileExistsByObjectName(objectName: string): Promise<boolean> {
  assertS3Configured();
  if (!objectName) {
    throw new Error('objectName é obrigatório para verificação.');
  }
  try {
    await s3.headObject({ Bucket: getS3BucketName(), Key: objectName }).promise();
    return true;
  } catch (err) {
    if (isS3NotFoundError(err)) return false;
    throw err;
  }
}

export async function fileExistsByUrl(fileUrl: string): Promise<boolean> {
  if (!fileUrl) {
    throw new Error('fileUrl é obrigatório para verificação.');
  }
  const key = getKeyFromUrl(fileUrl);
  if (!key) {
    throw new Error('Não foi possível extrair a chave da URL fornecida.');
  }
  return fileExistsByObjectName(key);
}

export async function getObjectStream(objectName: string): Promise<ObjectStreamResult> {
  assertS3Configured();
  if (!objectName) {
    throw new Error('objectName é obrigatório para stream.');
  }
  const bucket = getS3BucketName();
  const head = await s3.headObject({ Bucket: bucket, Key: objectName }).promise();
  const stream = s3.getObject({ Bucket: bucket, Key: objectName }).createReadStream();
  return {
    stream,
    contentType: head.ContentType || 'application/octet-stream',
    size: head.ContentLength ?? 0,
  };
}

export {
  getKeyFromUrl,
  getObjectNameFromPresignedUrl,
  getPublicObjectUrl,
  isOurBucketUrl,
};
