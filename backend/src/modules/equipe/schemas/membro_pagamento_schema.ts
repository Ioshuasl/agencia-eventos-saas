import { z } from 'zod';

export const listMembroPagamentosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  evento_id: z.coerce.number().int().positive().optional(),
});

export const saldoDevedorMembroQuerySchema = z.object({
  evento_id: z.coerce.number().int().positive().optional(),
});

export const membroPagamentoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListMembroPagamentosQuerySchema = z.infer<typeof listMembroPagamentosQuerySchema>;
export type SaldoDevedorMembroQuerySchema = z.infer<typeof saldoDevedorMembroQuerySchema>;
