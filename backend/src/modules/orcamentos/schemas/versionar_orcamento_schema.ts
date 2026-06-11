import { z } from 'zod';

export const versionarOrcamentoSchema = z.object({
  nome_evento: z.string().trim().min(1).optional(),
  descricao: z.string().trim().nullable().optional(),
});

export type VersionarOrcamentoSchema = z.infer<typeof versionarOrcamentoSchema>;
