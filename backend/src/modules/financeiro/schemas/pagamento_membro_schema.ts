import { z } from 'zod';

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

export const createPagamentoMembroSchema = z.object({
  membro_id: z.coerce.number().int().positive(),
  evento_id: z.coerce.number().int().positive(),
  valor_total: moneySchema,
});

export const updatePagamentoMembroSchema = z
  .object({
    valor_total: moneySchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const registrarPagamentoMembroSchema = z.object({
  valor: moneySchema,
});

export const listPagamentosMembrosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  evento_id: z.coerce.number().int().positive().optional(),
  membro_id: z.coerce.number().int().positive().optional(),
});

export const pagamentoMembroIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreatePagamentoMembroSchema = z.infer<typeof createPagamentoMembroSchema>;
export type UpdatePagamentoMembroSchema = z.infer<typeof updatePagamentoMembroSchema>;
export type RegistrarPagamentoMembroSchema = z.infer<typeof registrarPagamentoMembroSchema>;
export type ListPagamentosMembrosQuerySchema = z.infer<typeof listPagamentosMembrosQuerySchema>;
