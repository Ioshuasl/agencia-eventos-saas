import { z } from 'zod';

import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '@/enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';
import { UnidadeTempoEnum } from '@/enum/UnidadeTempoEnum'; // Importe o Enum criado

export const createLancamentoSchema = z.object({
  
  descricao: z.string({
    message: 'A descrição é obrigatória.',
  }).min(3, 'A descrição deve ter no mínimo 3 caracteres.'),
  
  valor: z.number({
    message: 'O valor é obrigatório.',
  }).positive('O valor deve ser positivo.'),
  
  tipo: z.nativeEnum(LancamentoTipoEnum, {
    message: 'O tipo é obrigatório.',
  }),

  data_vencimento: z.string().nullable(),
  
  data_liquidacao: z.string().nullable().optional(),
  
  status: z.nativeEnum(LancamentoStatusEnum).optional(), 
  
  categoria_entidade: z.nativeEnum(CategoriaEntidadeEnum, {
    message: 'A categoria da entidade é obrigatória.',
  }),
  
  entidade_id: z.number().int().positive().nullable().optional(),
  categoria_financeira_id: z.number().int().positive().nullable().optional(),
  evento_id: z.number().int().positive().optional().nullable(),

  // --- RECORRÊNCIA (Opcional) ---
  recorrencia: z.object({
    ativar: z.boolean(),
    intervalo: z.number().int().min(1, 'Mínimo 1'),
    unidade: z.nativeEnum(UnidadeTempoEnum),
    ocorrencias: z.number().int().min(2, 'Mínimo 2 parcelas')
  }).optional().nullable(),

});

export const updateLancamentoSchema = createLancamentoSchema.partial();

export type CreateLancamentoFormData = z.infer<typeof createLancamentoSchema>;
export type UpdateLancamentoFormData = z.infer<typeof updateLancamentoSchema>;