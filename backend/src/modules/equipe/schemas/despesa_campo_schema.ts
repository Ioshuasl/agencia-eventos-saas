import { z } from 'zod';
import { DESPESA_STATUS_VALUES } from '../../financeiro/enum/index.js';

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

export const createDespesaCampoSchema = z.object({
  evento_id: z.coerce.number().int().positive(),
  descricao: z.string().trim().min(1, 'Descrição é obrigatória').max(500),
  valor: moneySchema,
  categoria_id: z.coerce.number().int().positive().nullable().optional(),
});

export const listDespesasCampoQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  evento_id: z.coerce.number().int().positive().optional(),
  status: z.enum(DESPESA_STATUS_VALUES).optional(),
});

export const despesaCampoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateDespesaCampoSchema = z.infer<typeof createDespesaCampoSchema>;
export type ListDespesasCampoQuerySchema = z.infer<typeof listDespesasCampoQuerySchema>;
