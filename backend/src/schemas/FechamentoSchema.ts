import { z } from 'zod';

export const fechamentoSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do evento deve ser um número." }).transform(Number),
  }),
  body: z.object({
    data_vencimento: z.coerce.date({ message: 'A data de vencimento dos pagamentos é obrigatória.' }),
  }),
});