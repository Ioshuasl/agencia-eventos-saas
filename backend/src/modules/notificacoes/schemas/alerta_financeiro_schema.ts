import { z } from 'zod';

export const listarAlertasFinanceirosQuerySchema = z.object({
  dias_antecedencia: z.coerce.number().int().min(0).max(365).optional().default(7),
});

export const executarAlertasFinanceirosSchema = z.object({
  dry_run: z.boolean().optional().default(false),
  telefone_destino: z
    .string()
    .trim()
    .min(10, 'Telefone deve ter ao menos 10 dígitos')
    .max(20, 'Telefone deve ter no máximo 20 caracteres')
    .optional(),
  dias_antecedencia: z.coerce.number().int().min(0).max(365).optional().default(7),
});

export type ListarAlertasFinanceirosQuery = z.infer<typeof listarAlertasFinanceirosQuerySchema>;
export type ExecutarAlertasFinanceirosInput = z.infer<typeof executarAlertasFinanceirosSchema>;
