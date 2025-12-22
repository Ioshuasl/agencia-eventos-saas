import { z } from 'zod';

export const uniformeSchema = z.object({
  nome: z.string().min(1, { message: 'O nome do uniforme é obrigatório.' }),
  parte_superior: z.string().nullable().optional(),
  parte_inferior: z.string().nullable().optional(),
  calcados: z.string().nullable().optional(),
  beleza_acessorios: z.string().nullable().optional(),
});

export type UniformeFormData = z.infer<typeof uniformeSchema>;