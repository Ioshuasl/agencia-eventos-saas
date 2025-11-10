import { z } from 'zod';

// --- CORREÇÃO 1: Caminhos de importação relativos ---
import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '@/enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';

/**
 * Schema para validar a criação de um novo lançamento financeiro.
 */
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

  // Alinhado com a Interface (string | null)
  data_vencimento: z.string().nullable(),
  
  data_liquidacao: z.string().nullable().optional(),
  
  status: z.nativeEnum(LancamentoStatusEnum).optional(), 
  
  categoria_entidade: z.nativeEnum(CategoriaEntidadeEnum, {
    message: 'A categoria da entidade é obrigatória.',
  }),
  
  entidade_id: z.number().int().positive().nullable(),

  evento_id: z.number().int().positive().optional().nullable(),

})

export const updateLancamentoSchema = createLancamentoSchema.partial();

export type CreateLancamentoFormData = z.infer<typeof createLancamentoSchema>;
export type UpdateLancamentoFormData = z.infer<typeof updateLancamentoSchema>;