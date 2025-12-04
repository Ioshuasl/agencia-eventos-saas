import { z } from 'zod';
import { LancamentoTipoEnum } from '../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../enum/CategoriaEntidadeEnum';
import { UnidadeTempoEnum } from '../enum/UnidadeTempoEnum'; // Certifique-se de importar o Enum novo

/**
 * Schema para validar a criação de um novo lançamento financeiro.
 * Atualizado para suportar Categorias Financeiras e Regras de Recorrência.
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

    // --- Nova Validação: Categoria Financeira (Luz, Água, etc) ---
    categoria_financeira_id: z.number().int().positive().optional().nullable(),

    // Validação da Entidade (Quem paga/recebe)
    categoria_entidade: z.nativeEnum(CategoriaEntidadeEnum, {
      message: 'A categoria da entidade é obrigatória.',
    }),

    entidade_id: z.number().int().positive().optional().nullable(),

    evento_id: z.number().int().positive().optional().nullable(),
    
    forma_pagamento: z.string().optional().nullable(),

    // --- Nova Validação: Objeto de Recorrência ---
    // Este objeto é opcional. Se enviado, valida os campos internos.
    recorrencia: z.object({
      ativar: z.boolean(),
      intervalo: z.number().int().min(1, 'O intervalo deve ser de pelo menos 1 unitário.'),
      unidade: z.nativeEnum(UnidadeTempoEnum, {
        message: 'Unidade de tempo inválida (use dias, semanas, meses ou anos).',
      }),
      ocorrencias: z.number().int().min(2, 'Para ser uma recorrência, deve haver no mínimo 2 ocorrências.'),
    }).optional().nullable(),
  })
});

/**
 * Schema para validar a atualização de um lançamento financeiro.
 * Todos os campos se tornam opcionais.
 */
export const updateLancamentoSchema = z.object({
  body: createLancamentoSchema.shape.body.partial()
});


// Inferindo os tipos TypeScript a partir do Zod
export type CreateLancamentoFormData = z.infer<typeof createLancamentoSchema>['body'];
export type UpdateLancamentoFormData = z.infer<typeof updateLancamentoSchema>['body'];