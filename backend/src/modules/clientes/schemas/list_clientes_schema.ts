import { z } from 'zod';
import { CLIENTE_CLASSIFICACAO_VALUES, CLIENTE_TIPO_VALUES } from '../enum/index.js';

export const listClientesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  tipo: z.enum(CLIENTE_TIPO_VALUES).optional(),
  classificacao: z.enum(CLIENTE_CLASSIFICACAO_VALUES).optional(),
  ativo: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  q: z.string().trim().min(1).optional(),
});

export type ListClientesQuerySchema = z.infer<typeof listClientesQuerySchema>;
