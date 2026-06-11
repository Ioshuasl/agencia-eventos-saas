import { z } from 'zod';
import { EVENTO_DURACAO_TIPO_VALUES } from '../enum/index.js';

const dateField = z.coerce.date();

export const createEventoSchema = z
  .object({
    orcamento_id: z.coerce.number().int().positive(),
    nome: z.string().trim().min(1, 'Nome do evento é obrigatório'),
    descricao: z.string().trim().nullable().optional(),
    data_inicio: dateField,
    data_fim: dateField,
    duracao_tipo: z.enum(EVENTO_DURACAO_TIPO_VALUES).nullable().optional(),
    valor_previsto: z.coerce.number().nonnegative().optional(),
    valor_realizado: z.coerce.number().nonnegative().optional(),
  })
  .refine((data) => data.data_fim >= data.data_inicio, {
    message: 'data_fim deve ser igual ou posterior a data_inicio',
    path: ['data_fim'],
  });

export type CreateEventoSchema = z.infer<typeof createEventoSchema>;
