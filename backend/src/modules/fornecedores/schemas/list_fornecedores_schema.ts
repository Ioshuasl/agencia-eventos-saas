import { z } from 'zod';

export const listFornecedoresQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  ativo: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  q: z.string().trim().min(1).optional(),
});

export type ListFornecedoresQuerySchema = z.infer<typeof listFornecedoresQuerySchema>;
