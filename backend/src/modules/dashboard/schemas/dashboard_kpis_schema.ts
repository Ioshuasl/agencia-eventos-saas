import { z } from 'zod';

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD');

function startOfCurrentYear(): string {
  const year = new Date().getFullYear();
  return `${year}-01-01`;
}

function todayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

export const dashboardKpisQuerySchema = z
  .object({
    data_inicio: dateOnlySchema.optional(),
    data_fim: dateOnlySchema.optional(),
  })
  .transform((data) => ({
    data_inicio: data.data_inicio ?? startOfCurrentYear(),
    data_fim: data.data_fim ?? todayDateOnly(),
  }))
  .refine((data) => data.data_fim >= data.data_inicio, {
    message: 'data_fim deve ser igual ou posterior a data_inicio',
    path: ['data_fim'],
  });

export type DashboardKpisQuerySchema = z.infer<typeof dashboardKpisQuerySchema>;
