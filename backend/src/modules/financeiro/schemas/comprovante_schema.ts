import { z } from 'zod';

/** MIME types aceitos para comprovante de despesa (RF061 / FIN-08). */
export const COMPROVANTE_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const uploadComprovanteParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type UploadComprovanteParamSchema = z.infer<typeof uploadComprovanteParamSchema>;
