import { z } from 'zod';
import { onlyDigits } from '../../../shared/utils/normalize_login.js';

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

const cpfSchema = z
  .string()
  .trim()
  .min(1, 'CPF é obrigatório')
  .transform((value) => onlyDigits(value))
  .refine((digits) => digits.length === 11, { message: 'CPF deve conter 11 dígitos' });

const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(255, 'Nome deve ter no máximo 255 caracteres');

const telefoneSchema = z
  .union([
    z.string().trim().min(1).max(20, 'Telefone deve ter no máximo 20 caracteres'),
    z.literal('').transform(() => null),
    z.null(),
  ])
  .optional();

const nullableIdSchema = z
  .union([z.coerce.number().int().positive(), z.null()])
  .optional();

export const createUsuarioAdminSchema = z
  .object({
    user_id: z.coerce.number().int().positive().optional(),
    email: emailSchema.optional(),
    username: optionalUsernameSchema,
    senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').optional(),
    nome: nomeSchema,
    cpf: cpfSchema,
    telefone: telefoneSchema,
    cargo_id: nullableIdSchema,
    endereco_id: nullableIdSchema,
  })
  .superRefine((data, ctx) => {
    if (data.user_id !== undefined) return;
    if (!data.email) {
      ctx.addIssue({
        code: 'custom',
        message: 'E-mail é obrigatório ao criar usuário admin',
        path: ['email'],
      });
    }
    if (!data.senha) {
      ctx.addIssue({
        code: 'custom',
        message: 'Senha é obrigatória ao criar usuário admin',
        path: ['senha'],
      });
    }
  });

export const updateUsuarioAdminSchema = z
  .object({
    email: emailSchema.optional(),
    username: optionalUsernameSchema,
    senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').optional(),
    nome: nomeSchema.optional(),
    cpf: cpfSchema.optional(),
    telefone: telefoneSchema,
    cargo_id: nullableIdSchema,
    endereco_id: nullableIdSchema,
    ativo: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listUsuariosAdminQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  cargo_id: z.coerce.number().int().positive().optional(),
  ativo: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  q: z.string().trim().min(1).optional(),
});

export const usuarioAdminIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateUsuarioAdminSchema = z.infer<typeof createUsuarioAdminSchema>;
export type UpdateUsuarioAdminSchema = z.infer<typeof updateUsuarioAdminSchema>;
export type ListUsuariosAdminQuerySchema = z.infer<typeof listUsuariosAdminQuerySchema>;
