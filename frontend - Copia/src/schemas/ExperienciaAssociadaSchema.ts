import { z } from 'zod';

export const experienciaAssociadaSchema = z.object({
  id: z.number().int().positive({ message: 'O ID deve ser um número positivo.' }),
  descricao: z.string().min(1, { message: 'A descrição é obrigatória.' }),
  promotora_experiencia: z.object({
    tempo_em_meses: z.number().int().positive({ message: 'O tempo em meses deve ser um número positivo.' }),
  }),
});

export type ExperienciaAssociadaFormData = z.infer<typeof experienciaAssociadaSchema>;
