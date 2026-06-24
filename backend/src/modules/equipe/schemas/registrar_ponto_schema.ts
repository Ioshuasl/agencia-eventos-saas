import { z } from 'zod';
import { PONTO_TIPO_VALUES } from '../enum/ponto_tipo_enum.js';

export const registrarPontoSchema = z.object({
  diaria_id: z.coerce.number().int().positive(),
  tipo: z.enum(PONTO_TIPO_VALUES),
  form_version_id: z.coerce.number().int().positive().optional(),
  data_hora: z.coerce.date().optional(),
});

export const listPontosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  diaria_id: z.coerce.number().int().positive().optional(),
});

export const pontoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const diariaPontosParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type RegistrarPontoSchema = z.infer<typeof registrarPontoSchema>;
export type ListPontosQuerySchema = z.infer<typeof listPontosQuerySchema>;
