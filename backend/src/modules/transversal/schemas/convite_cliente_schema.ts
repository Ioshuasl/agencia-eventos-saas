import { z } from 'zod';



/** IDENT-02 — convite cliente (RF001d): perfil_id + credenciais, sem enum de perfil. */

export const conviteClienteSchema = z.object({

  perfil_id: z.coerce.number().int().positive(),

  email: z.string().trim().email('E-mail inválido'),

  senha: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),

  username: z.string().trim().min(1).max(120).nullable().optional(),

});



export type ConviteClienteSchema = z.infer<typeof conviteClienteSchema>;


