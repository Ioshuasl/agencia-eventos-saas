import z from "zod";
import { validarCPF } from '@/functions/validarCpf'; 

export const usuarioSchema = z.object({
  nome: z.string().min(1, { message: 'O nome é obrigatório.' }),
  email: z.string().email({ message: 'E-mail inválido.' }),
  username: z.string().min(1, { message: 'O nome de usuário é obrigatório.' }),
  
  cpf: z.string()
    .length(11, { message: 'O CPF deve ter 11 dígitos.' })
    .nullable()
    .optional()
    .or(z.literal(''))
    .refine(val => !val || validarCPF(val), { 
      message: "O CPF informado é inválido."
    }),

  numero_telefone: z.string()
    .length(11, { message: 'O telefone deve ter 11 dígitos (DDD + 9 + número).' })
    .nullable()
    .optional()
    .or(z.literal('')),

  senha: z.string().min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }).optional().or(z.literal('')),
  
  permissoes: z.array(z.number().int().positive()).optional(),
  configuracao_notificacoes: z.record(z.string(), z.boolean()).optional()
});

export type UsuarioFormData = z.infer<typeof usuarioSchema>;