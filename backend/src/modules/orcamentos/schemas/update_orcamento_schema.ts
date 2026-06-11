import { z } from 'zod';

export const updateOrcamentoSchema = z
  .object({
    cliente_id: z.coerce.number().int().positive().optional(),
    nome_evento: z.string().trim().min(1).optional(),
    descricao: z.string().trim().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const orcamentoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type UpdateOrcamentoSchema = z.infer<typeof updateOrcamentoSchema>;
