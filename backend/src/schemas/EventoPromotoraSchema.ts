import { z } from 'zod';

export const updateDetalhesSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID da participação deve ser um número." }).transform(Number),
  }),
  body: z.object({
    gastos_extras: z.number().nonnegative({ message: "Gastos extras devem ser um número não negativo." }).optional(),
    descontos: z.number().nonnegative({ message: "Descontos devem ser um número não negativo." }).optional(),
    relatorio: z.string().optional().nullable(),
  }).strict(),
});