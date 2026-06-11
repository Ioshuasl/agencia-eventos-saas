import { z } from 'zod';

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD');

const descricaoSchema = z
  .string()
  .trim()
  .min(1, 'Descrição é obrigatória')
  .max(500, 'Descrição deve ter no máximo 500 caracteres');

export const createChecklistDiarioSchema = z.object({
  data: dateOnlySchema,
  descricao: descricaoSchema,
  concluido: z.boolean().optional().default(false),
});

export const updateChecklistDiarioSchema = z
  .object({
    data: dateOnlySchema.optional(),
    descricao: descricaoSchema.optional(),
    concluido: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listChecklistDiarioQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  data: dateOnlySchema.optional(),
  concluido: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  user_id: z.coerce.number().int().positive().optional(),
});

export const checklistDiarioIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateChecklistDiarioSchema = z.infer<typeof createChecklistDiarioSchema>;
export type UpdateChecklistDiarioSchema = z.infer<typeof updateChecklistDiarioSchema>;
export type ListChecklistDiarioQuerySchema = z.infer<typeof listChecklistDiarioQuerySchema>;
