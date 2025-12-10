import { z } from 'zod';

// Schema base para os dados do corpo (body)
const perfilPromotoraBodySchema = z.object({
  nome: z.string()
    .min(3, { message: 'O nome do perfil deve ter no mínimo 3 caracteres.' })
    .max(100, { message: 'O nome do perfil deve ter no máximo 100 caracteres.' }),
});

// Schema para criação (POST)
export const createPerfilPromotoraSchema = z.object({
  body: perfilPromotoraBodySchema,
});

// Schema para atualização (PUT)
// O ID vem na URL (params) e os dados no corpo (body) podem ser parciais
export const updatePerfilPromotoraSchema = z.object({
  params: z.object({
    id: z.string()
      .regex(/^\d+$/, { message: "O ID do perfil deve ser um número." })
      .transform(Number),
  }),
  body: perfilPromotoraBodySchema.partial(),
});

// Schema genérico para rotas que só exigem o ID (GET One e DELETE)
export const perfilPromotoraIdSchema = z.object({
  params: z.object({
    id: z.string()
      .regex(/^\d+$/, { message: "O ID do perfil deve ser um número." })
      .transform(Number),
  })
});