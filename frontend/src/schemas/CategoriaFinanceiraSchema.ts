import { z } from 'zod';

export const categoriaFinanceiraSchema = z.object({
  nome: z.string({ message: 'O nome é obrigatório.' })
    .min(3, 'O nome deve ter no mínimo 3 caracteres.'),
  
  descricao: z.string().optional().nullable(),
  
  ativa: z.boolean(),
});

export type CategoriaFinanceiraFormData = z.infer<typeof categoriaFinanceiraSchema>;