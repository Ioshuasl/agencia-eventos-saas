import { z } from 'zod';

import { NOTA_FISCAL_STATUS_VALUES, NOTA_FISCAL_TIPO_VALUES } from '../enum/index.js';



const moneySchema = z.coerce

  .number()

  .positive('Valor deve ser maior que zero')

  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });



const numeroSchema = z.string().trim().min(1, 'Número é obrigatório').max(50);

const serieSchema = z.string().trim().min(1).max(20).nullable();



const emitidaEmSchema = z.coerce.date();



export const createNotaFiscalSchema = z.object({

  evento_id: z.coerce.number().int().positive().nullable().optional(),

  tipo: z.enum(NOTA_FISCAL_TIPO_VALUES),

  numero: numeroSchema,

  serie: serieSchema.optional(),

  valor: moneySchema,

  emitida_em: emitidaEmSchema,

  status: z.enum(NOTA_FISCAL_STATUS_VALUES).optional(),

});



export const updateNotaFiscalSchema = z

  .object({

    evento_id: z.coerce.number().int().positive().nullable().optional(),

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



export const listNotasFiscaisQuerySchema = z.object({

  page: z.coerce.number().int().positive().optional(),

  limit: z.coerce.number().int().positive().max(100).optional(),

  evento_id: z.coerce.number().int().positive().optional(),

  tipo: z.enum(NOTA_FISCAL_TIPO_VALUES).optional(),

  status: z.enum(NOTA_FISCAL_STATUS_VALUES).optional(),

});



export const notaFiscalIdParamSchema = z.object({

  id: z.coerce.number().int().positive(),

});



export type CreateNotaFiscalSchema = z.infer<typeof createNotaFiscalSchema>;

export type UpdateNotaFiscalSchema = z.infer<typeof updateNotaFiscalSchema>;

export type ListNotasFiscaisQuerySchema = z.infer<typeof listNotasFiscaisQuerySchema>;

