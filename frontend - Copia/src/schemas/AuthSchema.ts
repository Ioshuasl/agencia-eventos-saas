import z from "zod";

export const loginSchema = z.object({
  login: z.string().min(1, 'Este campo é obrigatório'),
  senha: z.string().min(1, 'A senha é obrigatória'),
});