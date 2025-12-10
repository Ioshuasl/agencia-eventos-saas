import z from "zod";

export const perfilPromotoraSchema = z.object({
  nome: z.string()
    .min(3, { message: 'O nome do perfil deve ter no mínimo 3 caracteres.' })
    .max(100, { message: 'O nome do perfil deve ter no máximo 100 caracteres.' })
    .nonempty({ message: 'O nome do perfil é obrigatório.' }),
});

export type PerfilPromotoraFormData = z.infer<typeof perfilPromotoraSchema>;