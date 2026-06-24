import { z } from 'zod';

export const getSegurancaPainelQuerySchema = z.object({
  logs_page: z.coerce.number().int().positive().optional(),
  logs_limit: z.coerce.number().int().positive().max(100).optional(),
});

export type GetSegurancaPainelQuerySchema = z.infer<typeof getSegurancaPainelQuerySchema>;
