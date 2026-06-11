import { z } from 'zod';

const permissionNomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(120, 'Nome deve ter no máximo 120 caracteres')
  .regex(
    /^(\*|[a-z0-9_]+:[a-z0-9_]+)$/i,
    'Use "*" ou o formato recurso:acao (ex.: users:read)',
  );

export const createPermissionSchema = z.object({
  nome: permissionNomeSchema,
});

export const updatePermissionSchema = z
  .object({
    nome: permissionNomeSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listPermissionsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
});

export const permissionIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreatePermissionSchema = z.infer<typeof createPermissionSchema>;
export type UpdatePermissionSchema = z.infer<typeof updatePermissionSchema>;
export type ListPermissionsQuerySchema = z.infer<typeof listPermissionsQuerySchema>;
