import { z } from 'zod';
import { RECEITA_STATUS_VALUES } from '../enum/index.js';

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

export const createReceitaParcelaSchema = z.object({
  valor: moneySchema,
  vencimento: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento deve estar no formato YYYY-MM-DD'),
  categoria_id: z.coerce.number().int().positive().nullable().optional(),
});

export const updateReceitaParcelaSchema = z
  .object({
    valor: moneySchema.optional(),
    vencimento: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento deve estar no formato YYYY-MM-DD')
      .optional(),
    categoria_id: z.coerce.number().int().positive().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const receitaParcelaIdParamSchema = z.object({
  receitaId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export type CreateReceitaParcelaSchema = z.infer<typeof createReceitaParcelaSchema>;
export type UpdateReceitaParcelaSchema = z.infer<typeof updateReceitaParcelaSchema>;

export const createReceitaSchema = z.object({
  evento_id: z.coerce.number().int().positive(),
  cliente_id: z.coerce.number().int().positive(),
  orcamento_id: z.coerce.number().int().positive().nullable().optional(),
  valor_total: moneySchema,
  parcelas: z.array(createReceitaParcelaSchema).min(1).optional(),
});

export const updateReceitaSchema = z
  .object({
    valor_total: moneySchema.optional(),
    status: z.enum(RECEITA_STATUS_VALUES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listReceitasQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  evento_id: z.coerce.number().int().positive().optional(),
  cliente_id: z.coerce.number().int().positive().optional(),
  status: z.enum(RECEITA_STATUS_VALUES).optional(),
});

export const receitaIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const receitaIdNestedParamSchema = z.object({
  receitaId: z.coerce.number().int().positive(),
});

export type CreateReceitaSchema = z.infer<typeof createReceitaSchema>;
export type UpdateReceitaSchema = z.infer<typeof updateReceitaSchema>;
export type ListReceitasQuerySchema = z.infer<typeof listReceitasQuerySchema>;
