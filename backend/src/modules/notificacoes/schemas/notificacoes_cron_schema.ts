import { z } from 'zod';

export const executarNotificacoesCronSchema = z.object({
  job: z.enum(['operacional', 'financeiro', 'todos']),
  dry_run: z.boolean().optional().default(true),
});

export type ExecutarNotificacoesCronInput = z.infer<typeof executarNotificacoesCronSchema>;
