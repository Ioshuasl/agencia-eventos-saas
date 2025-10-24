import { z } from 'zod';

// Esquema base para um produto (usado na criação)
export const produtoFornecedorCreateSchema = z.object({
  nome_produto: z.string().min(1, { message: 'O nome do produto é obrigatório.' }),
  categoria_produto: z.string().min(1, { message: 'A categoria do produto é obrigatória.' }),
  valor_unitario: z.number({ 
      message: "O valor unitário deve ser um número.",
    })
    .positive({ message: 'O valor unitário deve ser um número positivo.' }),
});

/**
 * Esquema para o 'Upsert' (Update or Insert) usado no array de produtos do Fornecedor.
 * O item no array pode ser:
 * 1. Um produto existente (com ID) para atualizar (campos são opcionais).
 * 2. Um produto novo (sem ID) para criar (campos são obrigatórios).
 */
export const produtoFornecedorUpsertSchema = z.union([
  // 1. Atualização (tem ID, campos são opcionais)
  z.object({
    id: z.number().int().positive(),
    nome_produto: z.string().min(1).optional(),
    categoria_produto: z.string().min(1).optional(),
    valor_unitario: z.number().positive().optional(),
  }),
  // 2. Criação (não tem ID, campos são obrigatórios)
  z.object({
    id: z.undefined().optional(), // Garante que 'id' não está presente ou é undefined
    nome_produto: z.string().min(1, { message: 'O nome do produto é obrigatório.' }),
    categoria_produto: z.string().min(1, { message: 'A categoria do produto é obrigatória.' }),
    valor_unitario: z.number({ message: "O valor unitário deve ser um número." })
                      .positive({ message: 'O valor unitário deve ser um número positivo.' }),
  })
]);


// --- Esquemas para o ProdutoFornecedorController (rotas independentes) ---

/**
 * Esquema para a rota: POST /produtos (criação avulsa)
 * (Usado pelo ProdutoFornecedorController)
 */
export const createProdutoAvulsoSchema = z.object({
  body: produtoFornecedorCreateSchema.extend({
    fornecedor_id: z.number().int().positive({ message: "O ID do fornecedor é obrigatório." })
  })
});

/**
 * Esquema para a rota: PUT /produtos/:id (atualização avulsa)
 * (Usado pelo ProdutoFornecedorController)
 */
export const updateProdutoAvulsoSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do produto deve ser um número." }).transform(Number),
  }),
  // Na atualização avulsa, todos os campos são opcionais
  body: produtoFornecedorCreateSchema.partial() 
});