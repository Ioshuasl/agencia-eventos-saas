import { z } from 'zod';
import { EVENTO_MEMBRO_STATUS_VALUES } from '../enum/index.js';

const moneyField = z.coerce
  .number({ message: 'valor_diaria_base inválido' })
  .nonnegative('valor_diaria_base deve ser zero ou positivo');

export const createEventoMembroSchema = z.object({
  membro_id: z.coerce.number().int().positive(),
  funcao_id: z.coerce.number().int().positive(),
  valor_diaria_base: moneyField,
  status: z.enum(EVENTO_MEMBRO_STATUS_VALUES).optional(),
});

export const updateEventoMembroSchema = z
  .object({
    membro_id: z.coerce.number().int().positive().optional(),
    funcao_id: z.coerce.number().int().positive().optional(),
    valor_diaria_base: moneyField.optional(),
    status: z.enum(EVENTO_MEMBRO_STATUS_VALUES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const eventoMembroIdParamSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export type CreateEventoMembroSchema = z.infer<typeof createEventoMembroSchema>;
export type UpdateEventoMembroSchema = z.infer<typeof updateEventoMembroSchema>;
