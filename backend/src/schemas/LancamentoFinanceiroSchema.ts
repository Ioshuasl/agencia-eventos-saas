// LancamentoFinanceiroSchema.ts (REFATORADO)

import { z } from 'zod';
// Importe os Enums corretos que espelham o backend
import { LancamentoTipoEnum } from '../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../enum/CategoriaEntidadeEnum';

/**
 * Schema para validar a criação de um novo lançamento financeiro.
 * Agora ele espelha a 'LancamentoFinanceiroInterface' e as expectativas do backend.
 */
export const createLancamentoSchema = z.object({
  descricao: z.string({
    message: 'A descrição é obrigatória.',
  }).min(3, 'A descrição deve ter no mínimo 3 caracteres.'),
  
  valor: z.coerce.number({
    message: 'O valor é obrigatório.',
  }).positive('O valor deve ser positivo.'),
  
  // CORRIGIDO: Usa o Enum 'LancamentoTipoEnum' (receber, pagar, outros)
  tipo: z.nativeEnum(LancamentoTipoEnum, {
    message: 'O tipo do lançamento é obrigatório.',
  }),
  
  data_vencimento: z.coerce.date({
    message: 'A data de vencimento é obrigatória.',
  }),

  // CORRIGIDO: Renomeado de 'data_pagamento' para 'data_liquidacao'
  data_liquidacao: z.coerce.date().optional().nullable(),
  
  // --- CAMPOS POLIMÓRFICOS OBRIGATÓRIOS ---
  // ADICIONADO: Agora o schema valida a categoria da entidade
  categoria_entidade: z.nativeEnum(CategoriaEntidadeEnum, {
    message: 'A categoria da entidade é obrigatória.',
  }),

  // ADICIONADO: Valida o ID da entidade (Cliente, Promotora, etc.)
  // O formulário no frontend será responsável por preencher este ID
  // com base na categoria_entidade selecionada.
  entidade_id: z.number().int().positive().optional().nullable(),
  // ----------------------------------------

  evento_id: z.number().int().positive().optional().nullable(),
  
  // Opcional: Adicionar outros campos da interface se o formulário for controlá-los
  forma_pagamento: z.string().optional().nullable(),
});
// REMOVIDO: 'fornecedor_id' e 'promotora_id'
// O formulário deve ter uma lógica para:
// SE categoria_entidade === 'promotora', ENTÃO entidade_id = (id da promotora selecionada)

/**
 * Schema para validar a atualização de um lançamento financeiro.
 * Todos os campos se tornam opcionais.
 */
export const updateLancamentoSchema = createLancamentoSchema.partial();


// Inferindo os tipos TypeScript
export type CreateLancamentoFormData = z.infer<typeof createLancamentoSchema>;
export type UpdateLancamentoFormData = z.infer<typeof updateLancamentoSchema>;