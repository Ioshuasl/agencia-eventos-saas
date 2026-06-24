import { z } from 'zod';
import { FORM_TEMPLATE_TIPO_VALUES } from '../enum/form_template_tipo_enum.js';

export const listFormResponsesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  evento_id: z.coerce.number().int().positive().optional(),
  user_id: z.coerce.number().int().positive().optional(),
  diaria_id: z.coerce.number().int().positive().optional(),
  template_tipo: z.enum(FORM_TEMPLATE_TIPO_VALUES).optional(),
  data_inicio: z.string().date().optional(),
  data_fim: z.string().date().optional(),
});

export type ListFormResponsesQuerySchema = z.infer<typeof listFormResponsesQuerySchema>;

export const formResponsesPorDiariaQuerySchema = z.object({
  evento_id: z.coerce.number().int().positive(),
  user_id: z.coerce.number().int().positive().optional(),
  template_tipo: z.enum(FORM_TEMPLATE_TIPO_VALUES).optional(),
});

export type FormResponsesPorDiariaQuerySchema = z.infer<typeof formResponsesPorDiariaQuerySchema>;

export const formResponseIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
