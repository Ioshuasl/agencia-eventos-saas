import { z } from 'zod';
import { EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES } from '../enum/index.js';

const dateField = z.coerce.date({ message: 'Data prevista inválida' });

export const createEventoCronogramaEtapaSchema = z.object({
  titulo: z.string().trim().min(1, 'Título é obrigatório'),
  descricao: z.string().trim().nullable().optional(),
  data_prevista: dateField,
  ordem: z.coerce.number().int().positive().optional(),
  responsavel_user_id: z.coerce.number().int().positive().nullable().optional(),
  status: z.enum(EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES).optional(),
});

export const updateEventoCronogramaEtapaSchema = z
  .object({
    titulo: z.string().trim().min(1).optional(),
    descricao: z.string().trim().nullable().optional(),
    data_prevista: dateField.optional(),
    ordem: z.coerce.number().int().positive().optional(),
    responsavel_user_id: z.coerce.number().int().positive().nullable().optional(),
    status: z.enum(EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const eventoCronogramaEtapaIdParamSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export type CreateEventoCronogramaEtapaSchema = z.infer<typeof createEventoCronogramaEtapaSchema>;
export type UpdateEventoCronogramaEtapaSchema = z.infer<typeof updateEventoCronogramaEtapaSchema>;
