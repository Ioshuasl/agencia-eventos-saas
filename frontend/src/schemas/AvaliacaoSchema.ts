import { z } from 'zod';
import { AvaliacaoEntidadeEnum } from '../enum/AvaliacaoEntidadeEnum';

export const createAvaliacaoSchema = z.object({

  entidade_tipo: z.nativeEnum(AvaliacaoEntidadeEnum, {
    message: 'O tipo da entidade é obrigatório.',
  }),
  entidade_id: z.number({
    message: 'O ID da entidade é obrigatório.',
  }).int().positive('O ID da entidade deve ser um número positivo.'),
  nota: z.number({
    message: 'A nota é obrigatória.',
  }).min(1, 'A nota mínima é 1.').max(5, 'A nota máxima é 5.'),
  comentario: z.string()
    .max(500, 'O comentário deve ter no máximo 500 caracteres.')
    .optional()
    .nullable(),
});

// Inferindo o tipo TypeScript a partir do schema
export type CreateAvaliacaoPayload = z.infer<typeof createAvaliacaoSchema>;