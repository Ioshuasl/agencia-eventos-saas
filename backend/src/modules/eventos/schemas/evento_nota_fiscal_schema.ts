import { z } from 'zod';
import {
  NOTA_FISCAL_STATUS_VALUES,
  NOTA_FISCAL_TIPO_VALUES,
} from '../../financeiro/enum/index.js';

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

const numeroSchema = z.string().trim().min(1, 'Número é obrigatório').max(50);
const serieSchema = z.string().trim().min(1).max(20).nullable();
const emitidaEmSchema = z.coerce.date();

export const eventoNotaFiscalIdParamSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export const createEventoNotaFiscalSchema = z.object({
  tipo: z.enum(NOTA_FISCAL_TIPO_VALUES),
  numero: numeroSchema,
  serie: serieSchema.optional(),
  valor: moneySchema,
  emitida_em: emitidaEmSchema,
  status: z.enum(NOTA_FISCAL_STATUS_VALUES).optional(),
});

export const updateEventoNotaFiscalSchema = z
  .object({
    tipo: z.enum(NOTA_FISCAL_TIPO_VALUES).optional(),
    numero: numeroSchema.optional(),
    serie: serieSchema.optional(),
    valor: moneySchema.optional(),
    emitida_em: emitidaEmSchema.optional(),
    status: z.enum(NOTA_FISCAL_STATUS_VALUES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listEventoNotasFiscaisQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  tipo: z.enum(NOTA_FISCAL_TIPO_VALUES).optional(),
  status: z.enum(NOTA_FISCAL_STATUS_VALUES).optional(),
});

export type CreateEventoNotaFiscalSchema = z.infer<typeof createEventoNotaFiscalSchema>;
export type UpdateEventoNotaFiscalSchema = z.infer<typeof updateEventoNotaFiscalSchema>;
export type ListEventoNotasFiscaisQuerySchema = z.infer<typeof listEventoNotasFiscaisQuerySchema>;
