import { z } from 'zod';
import { AvaliacaoEntidadeEnum } from '../interfaces/AvaliacaoEntidadeEnum';

export const createAvaliacaoSchema = z.object({
    body: z.object({
        entidade_tipo: z.nativeEnum(AvaliacaoEntidadeEnum, { message: "O tipo da entidade é inválido." }),
        entidade_id: z.number().positive({ message: 'O ID da entidade é obrigatório.' }),
        nota: z
            .number()
            .int()
            .min(1, { message: 'A nota deve ser no mínimo 1.' })
            .max(5, { message: 'A nota deve ser no máximo 5.' }),
        comentario: z.string().optional().nullable(),
    }),
});