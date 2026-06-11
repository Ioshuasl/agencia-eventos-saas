import { z } from 'zod';

const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(255, 'Nome deve ter no máximo 255 caracteres');

const descricaoSchema = z
  .string()
  .trim()
  .max(5000, 'Descrição deve ter no máximo 5000 caracteres')
  .nullable()
  .optional();

export const createFuncaoSchema = z.object({
  nome: nomeSchema,
  descricao: descricaoSchema,
});

export const updateFuncaoSchema = z
  .object({
    nome: nomeSchema.optional(),
    descricao: descricaoSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listFuncoesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
});

export const funcaoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateFuncaoSchema = z.infer<typeof createFuncaoSchema>;
export type UpdateFuncaoSchema = z.infer<typeof updateFuncaoSchema>;
export type ListFuncoesQuerySchema = z.infer<typeof listFuncoesQuerySchema>;
