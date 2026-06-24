import { z } from 'zod';

/** IDENT-03 — convite fornecedor (RF040c): perfil_id + credenciais, sem enum de perfil. */

export const conviteFornecedorSchema = z.object({
  perfil_id: z.coerce.number().int().positive(),
  email: z.string().trim().email('E-mail inválido'),
  senha: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),
  username: z.string().trim().min(1).max(120).nullable().optional(),
});

export type ConviteFornecedorSchema = z.infer<typeof conviteFornecedorSchema>;
