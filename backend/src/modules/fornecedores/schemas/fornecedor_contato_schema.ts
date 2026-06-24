import { z } from 'zod';

export const fornecedorContatoFornecedorIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const fornecedorContatoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
  contatoId: z.coerce.number().int().positive(),
});

export const createFornecedorContatoSchema = z.object({
  nome: z.string().trim().min(1, 'Nome é obrigatório'),
  telefone: z.string().trim().min(1, 'Telefone é obrigatório'),
  cargo: z.string().trim().nullable().optional(),
  email: z.string().trim().email('E-mail inválido').nullable().optional(),
  principal: z.boolean().optional(),
});

export const updateFornecedorContatoSchema = createFornecedorContatoSchema.partial();

export type CreateFornecedorContatoSchema = z.infer<typeof createFornecedorContatoSchema>;
export type UpdateFornecedorContatoSchema = z.infer<typeof updateFornecedorContatoSchema>;
