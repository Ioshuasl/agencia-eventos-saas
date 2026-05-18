import { getS3BucketName, getS3Region } from '../../config/s3.js';

const bucketName = () => getS3BucketName();
const region = () => getS3Region();

export function getPublicObjectUrl(objectName: string): string {
  const bucket = bucketName();
  if (!bucket || !objectName) return '';
  return `https://${bucket}.s3.${region()}.amazonaws.com/${encodeURIComponent(objectName).replace(/%2F/g, '/')}`;
}

/**
 * Indica se a URL aponta para o bucket S3 configurado (virtual-hosted, path-style ou presignada).
 */
export function isOurBucketUrl(fileUrl: string | null | undefined): boolean {
  if (!fileUrl || typeof fileUrl !== 'string') return false;
  try {
    const url = new URL(fileUrl.trim());
    const bucket = (bucketName() || '').toLowerCase();
    if (!bucket) return false;
    const host = url.hostname.toLowerCase();
    if (host.startsWith(`${bucket}.s3`) || host.startsWith(`${bucket}.s3-`)) {
      return true;
    }
    if (host.includes('.amazonaws.com')) {
      const p = url.pathname.replace(/^\/+/, '');
      if (p.toLowerCase().startsWith(`${bucket}/`)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Extrai a Key do objeto a partir de URL S3 (incl. presignada) ou path relativo (ex.: `pontos/...`).
 */
export function getKeyFromUrl(fileUrl: string | null | undefined): string | null {
  if (!fileUrl || typeof fileUrl !== 'string') return null;
  const trimmed = fileUrl.trim();

  if (!trimmed.startsWith('http') && !trimmed.includes('://')) {
    return trimmed.replace(/^\/+/, '');
  }

  try {
    const url = new URL(trimmed);
    const pathname = url.pathname.replace(/^\/+/, '');
    const bucket = bucketName();
    if (!pathname || !bucket) return null;

    const host = url.hostname.toLowerCase();

    if (host.startsWith(`${bucket.toLowerCase()}.`)) {
      return decodeURIComponent(pathname);
    }

    if (host.startsWith('s3.') && host.includes('amazonaws.com')) {
      const i = pathname.indexOf('/');
      if (i === -1) return null;
      const possibleBucket = pathname.slice(0, i);
      const rest = pathname.slice(i + 1);
      if (possibleBucket === bucket) {
        return decodeURIComponent(rest);
      }
    }

    return decodeURIComponent(pathname);
  } catch {
    return null;
  }
}

export function getObjectNameFromPresignedUrl(fileUrl: string): string | null {
  return getKeyFromUrl(fileUrl);
}
