import { z } from 'zod';

const createFormularioBodySchema = z.object({
  evento_id: z.number().positive({ message: 'O ID do evento é obrigatório.' }),
  titulo: z.string().min(1, { message: 'O título é obrigatório.' }),
  descricao: z.string().optional().nullable(),
});

export const createFormularioSchema = z.object({
  body: createFormularioBodySchema,
});

export const updateFormularioSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do formulário deve ser um número." }).transform(Number),
  }),
  body: createFormularioBodySchema.partial(),
});