import { z } from 'zod';
import { EVENTO_DURACAO_TIPO_VALUES, EVENTO_STATUS, EVENTO_STATUS_VALUES } from '../enum/index.js';

const dateField = z.coerce.date();

const updatableStatusValues = EVENTO_STATUS_VALUES.filter(
  (status) => status !== EVENTO_STATUS.CANCELADO,
) as [Exclude<(typeof EVENTO_STATUS_VALUES)[number], 'cancelado'>, ...Exclude<
  (typeof EVENTO_STATUS_VALUES)[number],
  'cancelado'
>[]];

export const updateEventoSchema = z
  .object({
    nome: z.string().trim().min(1).optional(),
    descricao: z.string().trim().nullable().optional(),
    data_inicio: dateField.optional(),
    data_fim: dateField.optional(),
    status: z.enum(updatableStatusValues).optional(),
    duracao_tipo: z.enum(EVENTO_DURACAO_TIPO_VALUES).nullable().optional(),
    valor_previsto: z.coerce.number().nonnegative().optional(),
    valor_realizado: z.coerce.number().nonnegative().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const eventoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type UpdateEventoSchema = z.infer<typeof updateEventoSchema>;
