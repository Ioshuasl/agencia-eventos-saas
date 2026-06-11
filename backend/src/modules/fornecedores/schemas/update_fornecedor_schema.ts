import { z } from 'zod';
import { createEnderecoSchema } from '../../enderecos/schemas/endereco_schema.js';
import { cnpjSchema } from './create_fornecedor_schema.js';

export const updateFornecedorSchema = z
  .object({
    nome: z.string().trim().min(1).optional(),
    cnpj: cnpjSchema.optional(),
    telefone: z.string().trim().nullable().optional(),
    email: z.string().trim().email('E-mail inválido').nullable().optional(),
    endereco_id: z.coerce.number().int().positive().nullable().optional(),
    endereco: createEnderecoSchema.optional(),
    ativo: z.boolean().optional(),
    user_id: z.coerce.number().int().positive().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const fornecedorIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type UpdateFornecedorSchema = z.infer<typeof updateFornecedorSchema>;
