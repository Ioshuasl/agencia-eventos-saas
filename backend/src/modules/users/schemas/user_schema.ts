import { z } from 'zod';
import { USER_TIPO_VALUES } from '../enum/index.js';

const emailSchema = z
  .string()
  .trim()
  .min(1, 'E-mail é obrigatório')
  .email('E-mail inválido')
  .transform((value) => value.toLowerCase());

const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username deve ter no mínimo 3 caracteres')
  .max(120, 'Username deve ter no máximo 120 caracteres')
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    'Username permite apenas letras, números, ponto, hífen e underscore',
  )
  .transform((value) => value.toLowerCase());

const optionalUsernameSchema = z
  .union([usernameSchema, z.literal('').transform(() => null), z.null()])
  .optional();

export const createUserSchema = z.object({
  email: emailSchema,
  username: optionalUsernameSchema,
  senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
  tipo: z.enum(USER_TIPO_VALUES),
  ativo: z.boolean().optional().default(true),
});

export const updateUserSchema = z
  .object({
    email: emailSchema.optional(),
    username: optionalUsernameSchema,
    senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').optional(),
    tipo: z.enum(USER_TIPO_VALUES).optional(),
    ativo: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  tipo: z.enum(USER_TIPO_VALUES).optional(),
  ativo: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  q: z.string().trim().min(1).optional(),
});

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateUserSchema = z.infer<typeof createUserSchema>;
export type UpdateUserSchema = z.infer<typeof updateUserSchema>;
export type ListUsersQuerySchema = z.infer<typeof listUsersQuerySchema>;
