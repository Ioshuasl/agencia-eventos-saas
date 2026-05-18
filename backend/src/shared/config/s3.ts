import AWS from 'aws-sdk';

/**
 * Nome do bucket: prioriza AWS_BUCKET_NAME (padrão legado) e aceita AWS_S3_BUCKET.
 */
export function getS3BucketName(): string {
  return process.env.AWS_BUCKET_NAME ?? process.env.AWS_S3_BUCKET ?? '';
}

export function getS3Region(): string {
  return process.env.AWS_REGION ?? 'us-east-1';
}

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: getS3Region(),
});

/** Cliente S3 singleton — configurado via variáveis de ambiente no deploy. */
export const s3 = new AWS.S3();

export function assertS3Configured(): void {
  if (!getS3BucketName()) {
    throw new Error(
      'Armazenamento S3 não configurado: defina AWS_BUCKET_NAME ou AWS_S3_BUCKET no ambiente.',
    );
  }
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error(
      'Credenciais AWS não configuradas: AWS_ACCESS_KEY_ID e AWS_SECRET_ACCESS_KEY são obrigatórias.',
    );
  }
}
