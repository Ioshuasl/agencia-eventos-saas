import { z } from 'zod';
import { MOVIMENTACAO_TIPO_VALUES, type MovimentacaoStatus } from '../../financeiro/interfaces/movimentacao_interface.js';
import { FORM_TEMPLATE_TIPO_VALUES } from '../../formularios/enum/form_template_tipo_enum.js';
import { EXPORT_DATASET_VALUES } from '../enum/exportacao_dataset_enum.js';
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

const dominioSelectorSchema = z.enum(RELATORIO_DOMINIO_VALUES);

const domainAliasSchema = z.enum([...RELATORIO_DOMINIO_VALUES, ...EXPORT_DATASET_VALUES] as [
  (typeof RELATORIO_DOMINIO_VALUES)[number],
  ...(typeof RELATORIO_DOMINIO_VALUES)[number][],
]);

const relatorioQueryBaseSchema = z.object({
  dominio: dominioSelectorSchema.optional(),
  dataset: z.enum(EXPORT_DATASET_VALUES).optional(),
  tipo: z
    .union([dominioSelectorSchema, z.enum(MOVIMENTACAO_TIPO_VALUES)])
    .optional(),
  evento_id: z.coerce.number().int().positive().optional(),
  user_id: z.coerce.number().int().positive().optional(),
  data_inicio: dateOnlySchema.optional(),
  data_fim: dateOnlySchema.optional(),
  template_tipo: z.enum(FORM_TEMPLATE_TIPO_VALUES).optional(),
  status: movimentacaoStatusSchema.optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});

export const relatorioQuerySchema = relatorioQueryBaseSchema
  .transform((data) => {
    const dominioFromTipo =
      data.tipo != null && domainAliasSchema.safeParse(data.tipo).success
        ? (data.tipo as (typeof RELATORIO_DOMINIO_VALUES)[number])
        : undefined;

    const movimentacaoTipo =
      data.tipo != null && MOVIMENTACAO_TIPO_VALUES.includes(data.tipo as (typeof MOVIMENTACAO_TIPO_VALUES)[number])
        ? (data.tipo as (typeof MOVIMENTACAO_TIPO_VALUES)[number])
        : undefined;

    return {
      dominio: data.dominio ?? data.dataset ?? dominioFromTipo,
      evento_id: data.evento_id,
      user_id: data.user_id,
      data_inicio: data.data_inicio,
      data_fim: data.data_fim,
      template_tipo: data.template_tipo,
      tipo: movimentacaoTipo,
      status: data.status,
      page: data.page,
      limit: data.limit,
    };
  })
  .refine((data) => data.dominio != null, {
    message: 'Informe dominio, dataset ou tipo (formularios | financeiro | operacional)',
    path: ['dominio'],
  })
  .refine(
    (data) =>
      data.data_inicio === undefined ||
      data.data_fim === undefined ||
      data.data_fim >= data.data_inicio,
    { message: 'data_fim deve ser igual ou posterior a data_inicio', path: ['data_fim'] },
  );

export type RelatorioQuerySchema = z.infer<typeof relatorioQuerySchema>;
