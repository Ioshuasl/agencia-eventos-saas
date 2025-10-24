import { z } from 'zod';

/**
 * Esquema para a rota: POST /categorias-fornecedor
 */
export const createCategoriaSchema = z.object({
  body: z.object({
    nome: z.string().min(1, { message: 'O nome da categoria é obrigatório.' }),
  }),
});

/**
 * Esquema para a rota: PUT /categorias-fornecedor/:id
 */
export const updateCategoriaSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID da categoria deve ser um número." }).transform(Number),
  }),
  body: z.object({
    // Na atualização, o nome é opcional, mas se for enviado, não pode ser vazio
    nome: z.string().min(1, { message: 'O nome da categoria é obrigatório.' }).optional(),
  }),
});

/**
 * Esquema para rotas que usam apenas o ID no parâmetro (GET por ID, DELETE)
 */
export const categoriaParamsSchema = z.object({
   params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID da categoria deve ser um número." }).transform(Number),
  }),
});