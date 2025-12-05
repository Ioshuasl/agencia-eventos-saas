import z from "zod";

export const loginSchema = z.object({
  login: z.string().min(1, 'Informe seu usuário, CPF ou e-mail'),
  senha: z.string().min(1, 'A senha é obrigatória'),
});