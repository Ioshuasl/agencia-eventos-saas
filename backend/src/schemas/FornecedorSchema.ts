import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';

const createFornecedorBodySchema = z.object({
  nome: z.string().min(1, { message: 'O nome é obrigatório.' }),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone: z.string().min(10, { message: 'O telefone é obrigatório.' }),
  endereco: enderecoSchema,
});

export const createFornecedorSchema = z.object({
  body: createFornecedorBodySchema,
});

export const updateFornecedorSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do fornecedor deve ser um número." }).transform(Number),
  }),
  body: createFornecedorBodySchema.partial(),
});