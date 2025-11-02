import { z } from 'zod';

/**
 * Schema para validar a criação de um novo lançamento financeiro.
 * Espelha as regras do 'createLancamentoSchema' do backend.
 */
export const createLancamentoSchema = z.object({
  descricao: z.string({
    message: 'A descrição é obrigatória.',
  }).min(3, 'A descrição deve ter no mínimo 3 caracteres.'),
  
  valor: z.coerce.number({
    message: 'O valor é obrigatório.',
  }).positive('O valor deve ser positivo.'),
  
  tipo: z.enum(['receita', 'despesa'], {
    message: 'O tipo (receita ou despesa) é obrigatório.',
  }),
  
  data_vencimento: z.coerce.date({
    message: 'A data de vencimento é obrigatória.',
  }),

  data_pagamento: z.coerce.date({message: 'Forneça uma data'
  }).optional().nullable(),
  
  evento_id: z.number().int().positive().optional().nullable(),
  fornecedor_id: z.number().int().positive().optional().nullable(),
  promotora_id: z.number().int().positive().optional().nullable(),
});

/**
 * Schema para validar a atualização de um lançamento financeiro.
 * Todos os campos se tornam opcionais.
 */
export const updateLancamentoSchema = createLancamentoSchema.partial();


// Inferindo os tipos TypeScript a partir dos schemas para uso nos formulários
export type CreateLancamentoFormData = z.infer<typeof createLancamentoSchema>;
export type UpdateLancamentoFormData = z.infer<typeof updateLancamentoSchema>;
