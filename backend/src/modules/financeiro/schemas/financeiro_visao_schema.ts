import { z } from 'zod';

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD');

export const financeiroEventoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const financeiroGraficosQuerySchema = z
  .object({
    data_inicio: dateOnlySchema,
    data_fim: dateOnlySchema.optional(),
  })
  .refine(
    (data) => data.data_fim === undefined || data.data_fim >= data.data_inicio,
    { message: 'data_fim deve ser igual ou posterior a data_inicio', path: ['data_fim'] },
  );

export type FinanceiroGraficosQuerySchema = z.infer<typeof financeiroGraficosQuerySchema>;
