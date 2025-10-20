import { z } from 'zod';

export const updateDetalhesSchema = z.object({
  gastos: z.coerce // 'coerce' tenta converter o valor do input (string) para número
    .number({
      message: 'Os gastos devem ser um número.',
    })
    .nonnegative('Os gastos não podem ser negativos.')
    .optional()
    .nullable(),
    
  descontos: z.coerce
    .number({
      message: 'Os descontos devem ser um número.',
    })
    .nonnegative('Os descontos não podem ser negativos.')
    .optional()
    .nullable(),
    
  relatorio: z.string()
    .max(2000, 'O relatório deve ter no máximo 2000 caracteres.')
    .optional()
    .nullable(),
});

// Inferindo o tipo TypeScript a partir do schema para uso no formulário
export type UpdateDetalhesFormData = z.infer<typeof updateDetalhesSchema>;
