import { z } from 'zod';
import { DESPESA_RECORRENTE_PERIODICIDADE_VALUES } from '../enum/index.js';

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

const descricaoSchema = z.string().trim().min(1, 'Descrição é obrigatória').max(500);

export const createDespesaRecorrenteSchema = z.object({
  descricao: descricaoSchema,
  valor: moneySchema,
  periodicidade: z.enum(DESPESA_RECORRENTE_PERIODICIDADE_VALUES),
});

export const updateDespesaRecorrenteSchema = z
  .object({
    descricao: descricaoSchema.optional(),
    valor: moneySchema.optional(),
    periodicidade: z.enum(DESPESA_RECORRENTE_PERIODICIDADE_VALUES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listDespesasRecorrentesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  periodicidade: z.enum(DESPESA_RECORRENTE_PERIODICIDADE_VALUES).optional(),
  q: z.string().trim().min(1).optional(),
});

export const despesaRecorrenteIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateDespesaRecorrenteSchema = z.infer<typeof createDespesaRecorrenteSchema>;
export type UpdateDespesaRecorrenteSchema = z.infer<typeof updateDespesaRecorrenteSchema>;
export type ListDespesasRecorrentesQuerySchema = z.infer<
  typeof listDespesasRecorrentesQuerySchema
>;
