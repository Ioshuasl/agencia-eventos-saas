import { z } from 'zod';
import { EVENTO_STATUS_VALUES } from '../enum/index.js';

export const listEventosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  cliente_id: z.coerce.number().int().positive().optional(),
  orcamento_id: z.coerce.number().int().positive().optional(),
  status: z.enum(EVENTO_STATUS_VALUES).optional(),
  q: z.string().trim().min(1).optional(),
});

export type ListEventosQuerySchema = z.infer<typeof listEventosQuerySchema>;
