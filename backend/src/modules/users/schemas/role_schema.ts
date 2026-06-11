import { z } from 'zod';

const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(120, 'Nome deve ter no máximo 120 caracteres');

export const createRoleSchema = z.object({
  nome: nomeSchema,
});

export const updateRoleSchema = z
  .object({
    nome: nomeSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listRolesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
});

export const roleIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateRoleSchema = z.infer<typeof createRoleSchema>;
export type UpdateRoleSchema = z.infer<typeof updateRoleSchema>;
export type ListRolesQuerySchema = z.infer<typeof listRolesQuerySchema>;
