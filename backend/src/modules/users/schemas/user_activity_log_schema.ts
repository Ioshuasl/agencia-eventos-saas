import { z } from 'zod';

export const listActivityLogQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  user_id: z.coerce.number().int().positive().optional(),
  entidade: z.string().trim().min(1).optional(),
  acao: z.string().trim().min(1).optional(),
});

export const activityLogIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListActivityLogQuerySchema = z.infer<typeof listActivityLogQuerySchema>;
