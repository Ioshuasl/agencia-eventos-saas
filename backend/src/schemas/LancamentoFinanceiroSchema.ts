import { z } from 'zod';
import { LancamentoTipoEnum } from '../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../enum/CategoriaEntidadeEnum';

/**
 * Schema para validar a criação de um novo lançamento financeiro.
 * Agora ele espelha a 'LancamentoFinanceiroInterface' e as expectativas do backend.
 */
export const createLancamentoSchema = z.object({
  body: z.object({
  descricao: z.string({
    message: 'A descrição é obrigatória.',
  }).min(3, 'A descrição deve ter no mínimo 3 caracteres.'),
  
  valor: z.coerce.number({
    message: 'O valor é obrigatório.',
  }).positive('O valor deve ser positivo.'),
  
  tipo: z.nativeEnum(LancamentoTipoEnum, {
    message: 'O tipo do lançamento é obrigatório.',
  }),
  
  data_vencimento: z.coerce.date({
    message: 'A data de vencimento é obrigatória.',
  }),

  data_liquidacao: z.coerce.date().optional().nullable(),

  categoria_entidade: z.nativeEnum(CategoriaEntidadeEnum, {
    message: 'A categoria da entidade é obrigatória.',
  }),

  entidade_id: z.number().int().positive().optional().nullable(),

  evento_id: z.number().int().positive().optional().nullable(),
  
  forma_pagamento: z.string().optional().nullable(),
  })
});

/**
 * Schema para validar a atualização de um lançamento financeiro.
 * Todos os campos se tornam opcionais.
 */
export const updateLancamentoSchema = createLancamentoSchema.partial();


// Inferindo os tipos TypeScript
export type CreateLancamentoFormData = z.infer<typeof createLancamentoSchema>;
export type UpdateLancamentoFormData = z.infer<typeof updateLancamentoSchema>;