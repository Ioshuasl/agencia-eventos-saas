// schemas/TipoEventoSchema.ts

import { z } from 'zod';

/**
 * Schema base para o corpo (body) da criação e atualização.
 */
const tipoEventoBodySchema = z.object({
  nome: z.string()
    .min(3, { message: 'O nome deve ter pelo menos 3 caracteres.' })
    .max(150, { message: 'O nome não pode exceder 150 caracteres.' }),
  
  ativo: z.boolean().optional().default(true),
});

/**
 * Schema para validar os parâmetros de rota (ex: /tipos-evento/1)
 */
const paramsSchema = z.object({
  id: z.string() // O parâmetro da URL é sempre string
    .regex(/^\d+$/, { message: "O ID na URL deve ser um número." })
    .transform(Number), // Converte a string para número
});

/**
 * Schema para validar os query params da rota GET (ex: ?incluirInativos=true)
 */
const querySchema = z.object({
  incluirInativos: z.string()
    .transform(val => val === 'true') // Converte 'true' (string) para true (boolean)
    .optional()
    .default(false), // Padrão é não incluir inativos
});

// ---- Schemas Exportados ----

/**
 * Schema para a rota de CRIAÇÃO (POST /tipos-evento)
 * Valida apenas o 'body'.
 */
export const createTipoEventoSchema = z.object({
  body: tipoEventoBodySchema,
});

/**
 * Schema para a rota de ATUALIZAÇÃO (PUT /tipos-evento/:id)
 * Valida 'params' e torna o 'body' parcial (campos opcionais).
 */
export const updateTipoEventoSchema = z.object({
  params: paramsSchema,
  body: tipoEventoBodySchema.partial(), // .partial() torna todos os campos opcionais
});

/**
 * Schema para rotas que usam apenas ID (GET por ID, DELETE)
 * Valida apenas 'params'.
 */
export const idParamSchema = z.object({
  params: paramsSchema,
});

/**
 * Schema para a rota de listagem (GET /tipos-evento)
 * Valida apenas 'query'.
 */
export const findAllTipoEventoSchema = z.object({
  query: querySchema.optional(),
});