import { z } from 'zod';

export const createCategoriaFinanceiraSchema = z.object({
  body: z.object({
    nome: z.string({
      message: 'O nome da categoria é obrigatório.',
    }).min(3, 'O nome deve ter no mínimo 3 caracteres.'),

    descricao: z.string().optional().nullable(),

    ativa: z.boolean().optional(),
  })
});

export const updateCategoriaFinanceiraSchema = createCategoriaFinanceiraSchema.partial();

export type CreateCategoriaFinanceiraFormData = z.infer<typeof createCategoriaFinanceiraSchema>;
export type UpdateCategoriaFinanceiraFormData = z.infer<typeof updateCategoriaFinanceiraSchema>;