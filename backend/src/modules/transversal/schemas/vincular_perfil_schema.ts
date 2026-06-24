import { z } from 'zod';
import { AUTOCADASTRO_PERFIL_VALUES } from '../enum/index.js';

const emailSchema = z
  .string()
  .trim()
  .min(1, 'E-mail é obrigatório')
  .email('E-mail inválido')
  .transform((value) => value.toLowerCase());

const optionalUsernameSchema = z
  .union([
    z
      .string()
      .trim()
      .min(3, 'Username deve ter no mínimo 3 caracteres')
      .max(120, 'Username deve ter no máximo 120 caracteres')
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        'Username permite apenas letras, números, ponto, hífen e underscore',
      )
      .transform((value) => value.toLowerCase()),
    z.literal('').transform(() => null),
    z.null(),
  ])
  .optional();

export const vincularPerfilSchema = z.object({
  perfil: z.enum(AUTOCADASTRO_PERFIL_VALUES),
  perfil_id: z.coerce.number().int().positive(),
});

export const criarEVincularPerfilSchema = vincularPerfilSchema.extend({
  email: emailSchema,
  senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
  username: optionalUsernameSchema,
  ativo: z.boolean().optional().default(true),
});

export type VincularPerfilSchema = z.infer<typeof vincularPerfilSchema>;
export type CriarEVincularPerfilSchema = z.infer<typeof criarEVincularPerfilSchema>;
