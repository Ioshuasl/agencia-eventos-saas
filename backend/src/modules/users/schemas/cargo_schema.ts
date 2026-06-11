import { z } from 'zod';

const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(255, 'Nome deve ter no máximo 255 caracteres');

export const createCargoSchema = z.object({
  nome: nomeSchema,
});

export const updateCargoSchema = z
  .object({
    nome: nomeSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listCargosQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
});

export const cargoIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateCargoSchema = z.infer<typeof createCargoSchema>;
export type UpdateCargoSchema = z.infer<typeof updateCargoSchema>;
export type ListCargosQuerySchema = z.infer<typeof listCargosQuerySchema>;
