import { z } from 'zod';
import { MEMBRO_FOTO_TIPO_VALUES } from '../enum/membro_foto_tipo_enum.js';

export const membroFotoParamsSchema = z.object({
  membroId: z.coerce.number().int().positive(),
});

export const membroFotoIdParamsSchema = membroFotoParamsSchema.extend({
  fotoId: z.coerce.number().int().positive(),
});

export const listMembroFotosQuerySchema = z.object({
  tipo: z.enum(MEMBRO_FOTO_TIPO_VALUES).optional(),
});

export const createMembroFotoSchema = z.object({
  tipo: z.enum(MEMBRO_FOTO_TIPO_VALUES),
  ordem: z.coerce.number().int().min(0).nullable().optional(),
  replace_foto_id: z.coerce.number().int().positive().optional(),
});

export type ListMembroFotosQuerySchema = z.infer<typeof listMembroFotosQuerySchema>;
export type CreateMembroFotoSchema = z.infer<typeof createMembroFotoSchema>;
