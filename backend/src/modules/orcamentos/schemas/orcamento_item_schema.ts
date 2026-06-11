import { z } from 'zod';

export const createOrcamentoItemSchema = z.object({
  descricao: z.string().trim().min(1, 'Descrição do item é obrigatória'),
  quantidade: z.coerce.number().int().positive('Quantidade deve ser positiva'),
  valor_unitario: z.coerce.number().nonnegative('Valor unitário não pode ser negativo'),
});

export const updateOrcamentoItemSchema = z
  .object({
    descricao: z.string().trim().min(1).optional(),
    quantidade: z.coerce.number().int().positive().optional(),
    valor_unitario: z.coerce.number().nonnegative().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const orcamentoItemIdParamSchema = z.object({
  orcamentoId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export type CreateOrcamentoItemSchema = z.infer<typeof createOrcamentoItemSchema>;
export type UpdateOrcamentoItemSchema = z.infer<typeof updateOrcamentoItemSchema>;
