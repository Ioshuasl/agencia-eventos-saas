import { z } from 'zod';

// Constantes para as regras de validação, facilitando a manutenção
const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Schema para validar um único arquivo de imagem.
 * Usado no front-end para verificar os arquivos antes do upload.
 */
const fileSchema = z.instanceof(File)
  .refine((file) => file.size <= MAX_FILE_SIZE_BYTES, {
    message: `O tamanho máximo do arquivo é ${MAX_FILE_SIZE_MB}MB.`,
  })
  .refine((file) => ALLOWED_IMAGE_TYPES.includes(file.type), {
    message: 'Formato de arquivo inválido. Apenas .jpg, .png e .webp são permitidos.',
  });

/**
 * Schema para validar o formulário de upload de fotos.
 * No backend, o 'uploadFotoSchema' pode validar outros campos de texto.
 * No frontend, usamos para validar o array de arquivos.
 */
export const uploadFotoSchema = z.object({
  fotos: z.array(fileSchema)
    .min(1, 'É necessário selecionar pelo menos uma foto.')
    .max(10, 'Você pode enviar no máximo 10 fotos por vez.'),
});

// Inferindo o tipo TypeScript para o formulário
export type UploadFotoFormData = z.infer<typeof uploadFotoSchema>;
