import { z } from 'zod';
import { createEnderecoSchema } from '../../enderecos/schemas/endereco_schema.js';
import { CLIENTE_CLASSIFICACAO_VALUES, CLIENTE_TIPO } from '../enum/index.js';

const cpfSchema = z
  .string()
  .trim()
  .min(1, 'CPF é obrigatório')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 11, { message: 'CPF deve conter 11 dígitos' });

const cnpjSchema = z
  .string()
  .trim()
  .min(1, 'CNPJ é obrigatório')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 14, { message: 'CNPJ deve conter 14 dígitos' });

const clienteCommonFieldsSchema = z.object({
  telefone: z.string().trim().nullable().optional(),
  email: z.string().trim().email('E-mail inválido').nullable().optional(),
  classificacao: z.enum(CLIENTE_CLASSIFICACAO_VALUES).nullable().optional(),
  endereco_id: z.coerce.number().int().positive().nullable().optional(),
  endereco: createEnderecoSchema.optional(),
  ativo: z.boolean().optional(),
  user_id: z.coerce.number().int().positive().nullable().optional(),
});

const createClientePfSchema = clienteCommonFieldsSchema.extend({
  tipo: z.literal(CLIENTE_TIPO.PF),
  nome: z.string().trim().min(1, 'Nome é obrigatório'),
  cpf: cpfSchema,
});

const createClientePjSchema = clienteCommonFieldsSchema.extend({
  tipo: z.literal(CLIENTE_TIPO.PJ),
  razao_social: z.string().trim().min(1, 'Razão social é obrigatória'),
  nome_fantasia: z.string().trim().nullable().optional(),
  cnpj: cnpjSchema,
});

export const createClienteSchema = z.discriminatedUnion('tipo', [
  createClientePfSchema,
  createClientePjSchema,
]);

const updateClientePfSchema = z.object({
  telefone: z.string().trim().nullable().optional(),
  email: z.string().trim().email('E-mail inválido').nullable().optional(),
  classificacao: z.enum(CLIENTE_CLASSIFICACAO_VALUES).nullable().optional(),
  endereco_id: z.coerce.number().int().positive().nullable().optional(),
  endereco: createEnderecoSchema.optional(),
  ativo: z.boolean().optional(),
  user_id: z.coerce.number().int().positive().nullable().optional(),
  nome: z.string().trim().min(1).optional(),
  cpf: cpfSchema.optional(),
});

const updateClientePjSchema = z.object({
  telefone: z.string().trim().nullable().optional(),
  email: z.string().trim().email('E-mail inválido').nullable().optional(),
  classificacao: z.enum(CLIENTE_CLASSIFICACAO_VALUES).nullable().optional(),
  endereco_id: z.coerce.number().int().positive().nullable().optional(),
  endereco: createEnderecoSchema.optional(),
  ativo: z.boolean().optional(),
  user_id: z.coerce.number().int().positive().nullable().optional(),
  razao_social: z.string().trim().min(1).optional(),
  nome_fantasia: z.string().trim().nullable().optional(),
  cnpj: cnpjSchema.optional(),
});

export const updateClienteSchema = z.union([updateClientePfSchema, updateClientePjSchema]);

export const clienteIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateClienteSchema = z.infer<typeof createClienteSchema>;
export type UpdateClienteSchema = z.infer<typeof updateClienteSchema>;
