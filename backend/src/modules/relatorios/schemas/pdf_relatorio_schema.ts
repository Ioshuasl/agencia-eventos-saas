import { z } from 'zod';
import {
  MOVIMENTACAO_TIPO_VALUES,
  type MovimentacaoStatus,
} from '../../financeiro/interfaces/movimentacao_interface.js';
import { FORM_TEMPLATE_TIPO_VALUES } from '../../formularios/enum/form_template_tipo_enum.js';
import { RELATORIO_DOMINIO_VALUES } from '../enum/relatorio_dominio_enum.js';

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

export const pdfRelatorioBodySchema = z
  .object({
    dominio: z.enum(RELATORIO_DOMINIO_VALUES),
    evento_id: z.number().int().positive().optional(),
    user_id: z.number().int().positive().optional(),
    data_inicio: dateOnlySchema.optional(),
    data_fim: dateOnlySchema.optional(),
    template_tipo: z.enum(FORM_TEMPLATE_TIPO_VALUES).optional(),
    tipo: z.enum(MOVIMENTACAO_TIPO_VALUES).optional(),
    status: movimentacaoStatusSchema.optional(),
    titulo: z.string().trim().min(1).max(200).optional(),
  })
  .refine(
    (data) =>
      data.data_inicio === undefined ||
      data.data_fim === undefined ||
      data.data_fim >= data.data_inicio,
    { message: 'data_fim deve ser igual ou posterior a data_inicio', path: ['data_fim'] },
  );

export type PdfRelatorioBodySchema = z.infer<typeof pdfRelatorioBodySchema>;
