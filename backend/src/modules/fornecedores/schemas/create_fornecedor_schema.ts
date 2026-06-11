import { z } from 'zod';
import { createEnderecoSchema } from '../../enderecos/schemas/endereco_schema.js';

export const cnpjSchema = z
  .string()
  .trim()
  .min(1, 'CNPJ é obrigatório')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 14, { message: 'CNPJ deve conter 14 dígitos' });

export const createFornecedorSchema = z.object({
  nome: z.string().trim().min(1, 'Nome é obrigatório'),
  cnpj: cnpjSchema,
  telefone: z.string().trim().nullable().optional(),
  email: z.string().trim().email('E-mail inválido').nullable().optional(),
  endereco_id: z.coerce.number().int().positive().nullable().optional(),
  endereco: createEnderecoSchema.optional(),
  ativo: z.boolean().optional(),
  user_id: z.coerce.number().int().positive().nullable().optional(),
});

export type CreateFornecedorSchema = z.infer<typeof createFornecedorSchema>;
