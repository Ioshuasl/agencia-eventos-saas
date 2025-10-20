import { z } from 'zod';

/**
 * Schema para validar a criação de uma nova avaliação.
 * Espelha as regras que o backend provavelmente tem para o 'createAvaliacaoSchema'.
 */
export const createAvaliacaoSchema = z.object({
  promotora_id: z.number({
    message: 'O ID da promotora é obrigatório.',
  }).int().positive('O ID da promotora deve ser um número positivo.'),
  
  avaliador_id: z.number({
    message: 'O ID do avaliador é obrigatório.',
  }).int().positive('O ID do avaliador deve ser um número positivo.'),
  
  evento_id: z.number({
    message: 'O ID do evento é obrigatório.',
  }).int().positive('O ID do evento deve ser um número positivo.'),
  
  nota: z.number({
    message: 'A nota é obrigatória.',
  }).min(1, 'A nota mínima é 1.').max(5, 'A nota máxima é 5.'),
  
  comentario: z.string()
    .max(500, 'O comentário deve ter no máximo 500 caracteres.')
    .optional()
    .nullable(),
});

// Inferindo o tipo TypeScript a partir do schema para uso nos formulários
export type CreateAvaliacaoFormData = z.infer<typeof createAvaliacaoSchema>;
