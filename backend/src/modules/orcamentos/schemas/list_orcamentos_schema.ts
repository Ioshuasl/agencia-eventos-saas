import { z } from 'zod';
import { ORCAMENTO_STATUS_VALUES } from '../enum/index.js';

export const listOrcamentosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  cliente_id: z.coerce.number().int().positive().optional(),
  status: z.enum(ORCAMENTO_STATUS_VALUES).optional(),
  orcamento_raiz_id: z.coerce.number().int().positive().optional(),
  q: z.string().trim().min(1).optional(),
});

export type ListOrcamentosQuerySchema = z.infer<typeof listOrcamentosQuerySchema>;
