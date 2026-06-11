import { z } from 'zod';

const moneyField = z.coerce
  .number({ message: 'Valor inválido' })
  .finite()
  .refine((value) => value >= 0, { message: 'Valor não pode ser negativo' });

export const createCentroCustoSchema = z.object({
  nome: z.string().trim().min(1, 'Nome é obrigatório'),
  descricao: z.string().trim().nullable().optional(),
  ativo: z.boolean().optional(),
});

export const updateCentroCustoSchema = z
  .object({
    nome: z.string().trim().min(1).optional(),
    descricao: z.string().trim().nullable().optional(),
    ativo: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listCentrosCustoQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().optional(),
  ativo: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
});

export const centroCustoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const createEventoBudgetItemSchema = z.object({
  descricao: z.string().trim().min(1, 'Descrição é obrigatória'),
  valor_previsto: moneyField,
  valor_realizado: moneyField.optional(),
  centro_custo_id: z.coerce.number().int().positive().nullable().optional(),
});

export const updateEventoBudgetItemSchema = z
  .object({
    descricao: z.string().trim().min(1).optional(),
    valor_previsto: moneyField.optional(),
    valor_realizado: moneyField.optional(),
    centro_custo_id: z.coerce.number().int().positive().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const eventoBudgetItemParamSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export const eventoBudgetEventoParamSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
});

export type ListCentrosCustoQuerySchema = z.infer<typeof listCentrosCustoQuerySchema>;
