import { z } from 'zod';
import { createEnderecoSchema } from '../../enderecos/schemas/endereco_schema.js';

const cnpjSchema = z
  .string()
  .trim()
  .min(1, 'CNPJ é obrigatório')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 14, { message: 'CNPJ deve conter 14 dígitos' });

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, { message: 'Cor deve estar no formato #RRGGBB' });

export const updateEmpresaConfigSchema = z
  .object({
    razao_social: z.string().trim().min(1).optional(),
    nome_fantasia: z.string().trim().min(1).optional(),
    cnpj: cnpjSchema.optional(),
    telefone: z.string().trim().optional(),
    email: z.string().trim().email('E-mail inválido').optional(),
    endereco_id: z.coerce.number().int().positive().nullable().optional(),
    endereco: createEnderecoSchema.optional(),
    cor_primaria: hexColorSchema.nullable().optional(),
    cor_secundaria: hexColorSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export type UpdateEmpresaConfigSchema = z.infer<typeof updateEmpresaConfigSchema>;

export const updateAutocadastroConfigSchema = z
  .object({
    autocadastro_cliente_ativo: z.boolean().optional(),
    autocadastro_fornecedor_ativo: z.boolean().optional(),
    autocadastro_membro_ativo: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const updatePortaisConfigSchema = z
  .object({
    portal_cliente_habilitado: z.boolean().optional(),
    portal_fornecedor_habilitado: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export type UpdateAutocadastroConfigSchema = z.infer<typeof updateAutocadastroConfigSchema>;
export type UpdatePortaisConfigSchema = z.infer<typeof updatePortaisConfigSchema>;

export const LOGO_ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
] as const;
