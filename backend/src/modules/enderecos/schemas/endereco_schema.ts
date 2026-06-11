import { z } from 'zod';
import { UF_VALUES } from '../enum/index.js';

const cepSchema = z
  .string()
  .transform((value) => value.replace(/\D/g, ''))
  .refine((value) => value.length === 8, { message: 'CEP deve conter 8 dígitos' });

const enderecoFieldsSchema = z.object({
  cep: cepSchema,
  logradouro: z.string().trim().min(1, 'Logradouro é obrigatório'),
  numero: z.string().trim().min(1, 'Número é obrigatório'),
  complemento: z.string().trim().nullable().optional(),
  bairro: z.string().trim().min(1, 'Bairro é obrigatório'),
  cidade: z.string().trim().min(1, 'Cidade é obrigatória'),
  uf: z.enum(UF_VALUES),
});

export const createEnderecoSchema = enderecoFieldsSchema;

export const updateEnderecoSchema = enderecoFieldsSchema.partial();

export const enderecoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateEnderecoSchema = z.infer<typeof createEnderecoSchema>;
export type UpdateEnderecoSchema = z.infer<typeof updateEnderecoSchema>;
