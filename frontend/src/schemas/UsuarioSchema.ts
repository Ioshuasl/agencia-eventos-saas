// src/schemas/UsuarioSchema.ts
import z from "zod";

export const usuarioSchema = z.object({
  nome: z.string().min(1, { message: 'O nome é obrigatório.' }),
  email: z.string().email({ message: 'E-mail inválido.' }),
  username: z.string().min(1, { message: 'O nome de usuário é obrigatório.' }),
  cpf: z.string().length(11, { message: 'O CPF deve ter 11 dígitos.' }).nullable().optional().or(z.literal('')),
  numero_telefone: z.string()
    .regex(/^\d{2}9\d{8}$/, { message: 'Formato de telefone inválido. Use 11 dígitos: DD9XXXXXXXX.' })
    .nullable()
    .optional()
    .or(z.literal('')),
  senha: z.string().min(6, { message: 'A senha deve ter no mínimo 6 caracteres.' }).optional().or(z.literal('')),
  permissoes: z.array(z.number().int().positive()).optional()
});

export type UsuarioFormData = z.infer<typeof usuarioSchema>;