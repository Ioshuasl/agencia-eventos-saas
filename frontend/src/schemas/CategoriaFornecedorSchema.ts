import { z } from 'zod';

export const categoriaFornecedorSchema = z.object({
  nome: z.string()
    .min(2, { message: 'O nome da categoria deve ter pelo menos 2 caracteres.' })
    .max(100, { message: 'O nome da categoria é muito longo.' }),
});

export type CategoriaFornecedorFormData = z.infer<typeof categoriaFornecedorSchema>;