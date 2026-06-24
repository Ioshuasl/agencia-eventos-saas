import { z } from 'zod';
import {
  MOVIMENTACAO_TIPO_VALUES,
  type MovimentacaoStatus,
} from '../interfaces/movimentacao_interface.js';

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD');

const movimentacaoStatusSchema = z.enum([
  'pendente',
  'pago',
  'vencido',
  'parcial',
  'paga',
  'cancelada',
] satisfies [MovimentacaoStatus, ...MovimentacaoStatus[]]);

export const listMovimentacoesQuerySchema = z
  .object({
    data_inicio: dateOnlySchema.optional(),
    data_fim: dateOnlySchema.optional(),
    evento_id: z.coerce.number().int().positive().optional(),
    tipo: z.enum(MOVIMENTACAO_TIPO_VALUES).optional(),
    status: movimentacaoStatusSchema.optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  })
  .refine(
    (data) =>
      data.data_inicio === undefined ||
      data.data_fim === undefined ||
      data.data_fim >= data.data_inicio,
    { message: 'data_fim deve ser igual ou posterior a data_inicio', path: ['data_fim'] },
  );

export type ListMovimentacoesQuerySchema = z.infer<typeof listMovimentacoesQuerySchema>;
