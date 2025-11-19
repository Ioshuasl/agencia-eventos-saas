import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema';
import { produtoFornecedorCreateSchema, produtoFornecedorUpsertSchema } from './ProdutoFornecedorSchema';

const createFornecedorBodySchema = z.object({
  nome: z.string().min(1, { message: 'O nome é obrigatório.' }),
  cnpj: z.string().min(14, { message: 'O CNPJ deve ter no mínimo 14 dígitos.' }),
  telefone: z.string().min(10, { message: 'O telefone é obrigatório.' }),
  categoriaFornecedor_id: z.number({
    message: "O ID da categoria deve ser um número.",
  })
    .int()
    .positive({ message: "O ID da categoria deve ser um número positivo." })
    .optional(),
  endereco: enderecoSchema,
  produtos: z.array(produtoFornecedorCreateSchema).optional(),
});

export const createFornecedorSchema = z.object({
  body: createFornecedorBodySchema,
});

const updateFornecedorBodySchema = z.object({
  nome: z.string().min(1).optional(),
  cnpj: z.string().min(14).optional(),
  telefone: z.string().min(10).optional(),
  categoriaFornecedor_id: z.number()
    .int()
    .positive({ message: "O ID da categoria deve ser um número positivo." })
    .optional(),

  endereco: enderecoSchema.partial().optional(),
  produtos: z.array(produtoFornecedorUpsertSchema).optional(),
});

export const updateFornecedorSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do fornecedor deve ser um número." }).transform(Number),
  }),
  body: updateFornecedorBodySchema,
});