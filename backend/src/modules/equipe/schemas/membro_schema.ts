import { z } from 'zod';
import { createEnderecoSchema } from '../../enderecos/schemas/endereco_schema.js';
import { MEMBRO_TIPO_VALUES, PIX_TIPO_VALUES } from '../../users/users_public.js';

export const cpfMembroSchema = z
  .string()
  .trim()
  .min(1, 'CPF é obrigatório')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 11, { message: 'CPF deve conter 11 dígitos' });

const dadosBancariosSchema = z.object({
  pix_chave: z.string().trim().max(255).nullable().optional(),
  pix_tipo: z.enum(PIX_TIPO_VALUES).nullable().optional(),
  banco: z.string().trim().max(120).nullable().optional(),
  agencia: z.string().trim().max(20).nullable().optional(),
  conta: z.string().trim().max(30).nullable().optional(),
});

const membroCommonFieldsSchema = z.object({
  telefone: z.string().trim().max(20).nullable().optional(),
  funcao_padrao_id: z.coerce.number().int().positive().nullable().optional(),
  observacoes: z.string().trim().max(5000).nullable().optional(),
  endereco_id: z.coerce.number().int().positive().nullable().optional(),
  endereco: createEnderecoSchema.optional(),
  ativo: z.boolean().optional(),
  user_id: z.coerce.number().int().positive().nullable().optional(),
});

export const createMembroSchema = membroCommonFieldsSchema
  .merge(dadosBancariosSchema)
  .extend({
    nome: z.string().trim().min(1, 'Nome é obrigatório').max(255),
    cpf: cpfMembroSchema,
    tipo: z.enum(MEMBRO_TIPO_VALUES),
  })
  .refine((data) => !(data.endereco_id != null && data.endereco), {
    message: 'Informe endereco_id ou endereco aninhado, não ambos',
    path: ['endereco'],
  });

export const updateMembroSchema = membroCommonFieldsSchema
  .merge(dadosBancariosSchema)
  .extend({
    nome: z.string().trim().min(1).max(255).optional(),
    cpf: cpfMembroSchema.optional(),
    tipo: z.enum(MEMBRO_TIPO_VALUES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  })
  .refine((data) => !(data.endereco_id != null && data.endereco), {
    message: 'Informe endereco_id ou endereco aninhado, não ambos',
    path: ['endereco'],
  });

export const listMembrosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
  ativo: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  tipo: z.enum(MEMBRO_TIPO_VALUES).optional(),
  funcao_padrao_id: z.coerce.number().int().positive().optional(),
});

export const membroIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const setMembroTagsSchema = z.object({
  tag_ids: z.array(z.coerce.number().int().positive()).default([]),
});

export type CreateMembroSchema = z.infer<typeof createMembroSchema>;
export type UpdateMembroSchema = z.infer<typeof updateMembroSchema>;
export type ListMembrosQuerySchema = z.infer<typeof listMembrosQuerySchema>;
export type SetMembroTagsSchema = z.infer<typeof setMembroTagsSchema>;
