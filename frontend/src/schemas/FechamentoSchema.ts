import { z } from 'zod';

/**
 * Schema para validar os dados necessários para executar o fechamento de pagamentos.
 * Espelha o 'fechamentoSchema' do backend.
 */
export const fechamentoSchema = z.object({
  data_vencimento: z.coerce.date({
    message: 'A data de vencimento é obrigatória.'
  }),
});

// Inferindo o tipo TypeScript a partir do schema para uso no formulário
export type FechamentoFormData = z.infer<typeof fechamentoSchema>;