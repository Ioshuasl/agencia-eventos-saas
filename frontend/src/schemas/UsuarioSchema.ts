import { z } from 'zod';

export const usuarioSchema = z.object({
  nome: z.string().min(3, { message: 'O nome deve ter pelo menos 3 caracteres.' }),
  email: z.string().email({ message: 'Insira um e-mail válido.' }),
  username: z.string().min(3, { message: 'O usuário deve ter pelo menos 3 caracteres.' }),
  
  // CORREÇÃO AQUI: Transform remove não-dígitos antes de validar
  cpf: z.string()
    .transform((val) => val.replace(/\D/g, '')) 
    .refine((val) => val.length === 11, { message: 'O CPF deve ter 11 dígitos.' }),

  numero_telefone: z.string()
    .transform((val) => val.replace(/\D/g, ''))
    .optional(),

  senha: z.string().optional().or(z.literal('')), // Senha opcional na edição
  
  permissoes: z.array(z.number()).default([]),
  
  configuracao_notificacoes: z.record(z.string(), z.boolean()).optional()
});

export type UsuarioFormData = z.input<typeof usuarioSchema>;