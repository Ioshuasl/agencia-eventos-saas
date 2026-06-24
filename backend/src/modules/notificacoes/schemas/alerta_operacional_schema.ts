import { z } from 'zod';

export const executarAlertasOperacionaisSchema = z.object({
  dry_run: z.boolean().optional().default(false),
  telefone_destino: z
    .string()
    .trim()
    .min(10, 'Telefone deve ter ao menos 10 dígitos')
    .max(20, 'Telefone deve ter no máximo 20 caracteres')
    .optional(),
});

export type ExecutarAlertasOperacionaisInput = z.infer<typeof executarAlertasOperacionaisSchema>;
