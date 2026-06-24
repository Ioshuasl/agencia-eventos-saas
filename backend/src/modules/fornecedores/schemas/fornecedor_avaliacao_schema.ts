import { z } from 'zod';

export const fornecedorAvaliacaoFornecedorIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const createFornecedorAvaliacaoSchema = z.object({
  evento_id: z.coerce.number().int().positive(),
  nota: z.coerce.number().int().min(1).max(5),
  comentario: z.string().trim().nullable().optional(),
});

export type CreateFornecedorAvaliacaoSchema = z.infer<typeof createFornecedorAvaliacaoSchema>;
