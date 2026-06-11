import { z } from 'zod';

const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(120, 'Nome deve ter no máximo 120 caracteres');

export const createMembroTagSchema = z.object({
  nome: nomeSchema,
});

export const listMembroTagsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
});

export const membroTagIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateMembroTagSchema = z.infer<typeof createMembroTagSchema>;
export type ListMembroTagsQuerySchema = z.infer<typeof listMembroTagsQuerySchema>;
