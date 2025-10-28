import { z } from 'zod';

// Constantes (sem alterações)
const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Schema para validar um único arquivo (sem alterações)
const fileSchema = z.instanceof(File)
  .refine(file => file.size <= MAX_FILE_SIZE_BYTES, { message: `O tamanho máximo do arquivo é ${MAX_FILE_SIZE_MB}MB.` })
  .refine(file => ALLOWED_IMAGE_TYPES.includes(file.type), { message: 'Formato inválido. Apenas .jpg, .png, .webp e .gif.' });

// Schema para validar o formulário de upload (sem alterações)
export const uploadFotoSchema = z.object({
  fotos: z.array(fileSchema)
    .min(1, 'É necessário selecionar pelo menos uma foto.')
    .max(10, 'Você pode enviar no máximo 10 fotos por vez.'),
  // O schema no backend também validará params, mas não precisamos dele nos frontend
  // params: z.object({ eventoId: z.coerce.number().int().positive() }).optional() 
});

/**
 * Schema para validar o corpo da requisição DELETE /fotos (exclusão em massa)
 */
export const deleteFotosBodySchema = z.object({
  body: z.object({
    fotoIds: z.array(z.number().int().positive())
      .min(1, { message: 'É necessário fornecer pelo menos um ID de foto.' }),
  }),
});

// --- NOVO SCHEMA ---
/**
 * Schema para validar os parâmetros da rota DELETE /fotos/:fotoId
 */
export const deleteFotoParamsSchema = z.object({
  params: z.object({
    fotoId: z.coerce.number().int().positive({ message: 'ID da foto inválido.' }),
  }),
});

export const downloadFotoParamsSchema = z.object({
  params: z.object({
    fotoId: z.coerce.number().int().positive({ message: 'ID da foto inválido.' }),
  }),
});

/**
 * Schema para validar o corpo da requisição POST /fotos/download-zip
 */
export const downloadZipFotosBodySchema = z.object({
  body: z.object({
    fotoIds: z.array(z.number().int().positive())
      .min(1, { message: 'É necessário fornecer pelo menos um ID de foto.' }),
  }),
});

/**
 * Schema para validar os parâmetros da rota POST /eventos/:eventoId/fotos/download-zip
 */
export const downloadZipEventoParamsSchema = z.object({
  params: z.object({
    eventoId: z.coerce.number().int().positive({ message: 'ID do evento inválido.' }),
  }),
});


export type UploadFotoFormData = z.infer<typeof uploadFotoSchema>;