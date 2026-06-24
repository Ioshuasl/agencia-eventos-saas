import { z } from 'zod';
import { createClienteSchema } from '../../clientes/schemas/cliente_schema.js';
import { createFornecedorSchema } from '../../fornecedores/schemas/create_fornecedor_schema.js';
import { createMembroSchema } from '../../equipe/schemas/membro_schema.js';
import { AUTOCADASTRO_PERFIL_VALUES } from '../enum/index.js';

const credenciaisSchema = z.object({
  email: z.string().trim().email('E-mail inválido'),
  senha: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),
  username: z.string().trim().min(1).max(120).nullable().optional(),
});

export const cadastroClienteSchema = createClienteSchema.and(credenciaisSchema);

export const cadastroFornecedorSchema = createFornecedorSchema.and(credenciaisSchema);

export const cadastroMembroSchema = createMembroSchema.and(credenciaisSchema);

export const aceitarConviteSchema = credenciaisSchema.extend({
  perfil: z.enum(AUTOCADASTRO_PERFIL_VALUES),
  perfil_id: z.coerce.number().int().positive(),
});

export const listAutocadastrosQuerySchema = z.object({
  perfil: z.enum(AUTOCADASTRO_PERFIL_VALUES).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const gestaoAutocadastroParamsSchema = z.object({
  perfil: z.enum(AUTOCADASTRO_PERFIL_VALUES),
  id: z.coerce.number().int().positive(),
});

export type CadastroClienteSchema = z.infer<typeof cadastroClienteSchema>;
export type CadastroFornecedorSchema = z.infer<typeof cadastroFornecedorSchema>;
export type CadastroMembroSchema = z.infer<typeof cadastroMembroSchema>;
export type AceitarConviteSchema = z.infer<typeof aceitarConviteSchema>;
export type ListAutocadastrosQuerySchema = z.infer<typeof listAutocadastrosQuerySchema>;
