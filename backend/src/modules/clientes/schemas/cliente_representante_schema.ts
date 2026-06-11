import { z } from 'zod';

const cpfSchema = z
  .string()
  .trim()
  .min(1, 'CPF é obrigatório')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 11, { message: 'CPF deve conter 11 dígitos' });

export const clienteIdParamSchema = z.object({
  clienteId: z.coerce.number().int().positive(),
});

export const representanteIdParamSchema = z.object({
  clienteId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export const createClienteRepresentanteSchema = z.object({
  nome: z.string().trim().min(1, 'Nome é obrigatório'),
  cpf: cpfSchema,
  telefone: z.string().trim().nullable().optional(),
  email: z.string().trim().email('E-mail inválido').nullable().optional(),
  cargo: z.string().trim().nullable().optional(),
  principal: z.boolean().optional(),
  ativo: z.boolean().optional(),
  user_id: z.coerce.number().int().positive().nullable().optional(),
});

export const updateClienteRepresentanteSchema = createClienteRepresentanteSchema.partial();

export type CreateClienteRepresentanteSchema = z.infer<typeof createClienteRepresentanteSchema>;
export type UpdateClienteRepresentanteSchema = z.infer<typeof updateClienteRepresentanteSchema>;
