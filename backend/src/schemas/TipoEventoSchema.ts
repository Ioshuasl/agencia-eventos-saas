import { z } from 'zod';

const tipoEventoBodySchema = z.object({
  nome: z.string()
    .min(3, { message: 'O nome deve ter pelo menos 3 caracteres.' })
    .max(150, { message: 'O nome não pode exceder 150 caracteres.' }),
  
  ativo: z.boolean().optional().default(true),
});

const paramsSchema = z.object({
  id: z.string()
    .regex(/^\d+$/, { message: "O ID na URL deve ser um número." })
    .transform(Number),
});

const querySchema = z.object({
  incluirInativos: z.string()
    .transform(val => val === 'true')
    .optional()
    .default(false),
});

export const createTipoEventoSchema = z.object({
  body: tipoEventoBodySchema,
});

export const updateTipoEventoSchema = z.object({
  params: paramsSchema,
  body: tipoEventoBodySchema.partial(),
});

export const idParamSchema = z.object({
  params: paramsSchema,
});

export const findAllTipoEventoSchema = z.object({
  query: querySchema.optional(),
});