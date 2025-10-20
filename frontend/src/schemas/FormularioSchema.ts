import { z } from 'zod';

export const createFormularioSchema = z.object({
  titulo: z.string({
    message: 'O título do formulário é obrigatório.',
  }).min(3, 'O título deve ter no mínimo 3 caracteres.'),
  
  descricao: z.string()
    .max(500, 'A descrição deve ter no máximo 500 caracteres.')
    .optional()
    .nullable(),
});

/**
 * Schema para validar a atualização de um formulário.
 * Todos os campos se tornam opcionais.
 */
export const updateFormularioSchema = createFormularioSchema.partial();


// Inferindo os tipos TypeScript a partir dos schemas para uso nos formulários
export type CreateFormularioFormData = z.infer<typeof createFormularioSchema>;
export type UpdateFormularioFormData = z.infer<typeof updateFormularioSchema>;
