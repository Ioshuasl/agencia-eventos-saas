import { z } from 'zod';

export const enviarWhatsappSchema = z.object({
  telefone: z
    .string()
    .trim()
    .min(10, 'Telefone deve ter ao menos 10 dígitos')
    .max(20, 'Telefone deve ter no máximo 20 caracteres'),
  mensagem: z
    .string()
    .trim()
    .min(1, 'Mensagem é obrigatória')
    .max(4096, 'Mensagem deve ter no máximo 4096 caracteres'),
});

export type EnviarWhatsappInput = z.infer<typeof enviarWhatsappSchema>;
