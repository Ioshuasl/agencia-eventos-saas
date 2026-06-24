import { z } from 'zod';
import { FORM_TEMPLATE_TIPO_VALUES } from '../enum/index.js';
import { formFieldInputSchema } from './form_field_schema.js';

const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Nome é obrigatório')
  .max(255, 'Nome deve ter no máximo 255 caracteres');

const tipoSchema = z.enum(FORM_TEMPLATE_TIPO_VALUES);

export const createFormTemplateSchema = z.object({
  nome: nomeSchema,
  tipo: tipoSchema,
  ativo: z.boolean().optional().default(true),
  campos: z.array(formFieldInputSchema).optional(),
});

export const updateFormTemplateSchema = z
  .object({
    nome: nomeSchema.optional(),
    tipo: tipoSchema.optional(),
    ativo: z.boolean().optional(),
    campos: z.array(formFieldInputSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const listFormTemplatesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().min(1).optional(),
  ativo: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
});

export const formTemplateIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateFormTemplateSchema = z.infer<typeof createFormTemplateSchema>;
export type UpdateFormTemplateSchema = z.infer<typeof updateFormTemplateSchema>;
export type ListFormTemplatesQuerySchema = z.infer<typeof listFormTemplatesQuerySchema>;
