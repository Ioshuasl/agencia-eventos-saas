import { z } from 'zod';
import { FORM_VERSION_CONTEXTO_TIPO_VALUES } from '../enum/index.js';

const contextoTipoSchema = z.enum(FORM_VERSION_CONTEXTO_TIPO_VALUES);

const contextoRefSchema = z.coerce.number().int().positive();

export const createFormVersionSchema = z
  .object({
    contexto_tipo: contextoTipoSchema.optional(),
    contexto_ref: contextoRefSchema.optional(),
  })
  .refine(
    (data) =>
      (data.contexto_tipo === undefined && data.contexto_ref === undefined) ||
      (data.contexto_tipo !== undefined && data.contexto_ref !== undefined),
    { message: 'contexto_tipo e contexto_ref devem ser informados juntos' },
  );

export const updateFormVersionSchema = z
  .object({
    contexto_tipo: contextoTipoSchema.nullable().optional(),
    contexto_ref: contextoRefSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  })
  .superRefine((data, ctx) => {
    const hasTipo = data.contexto_tipo !== undefined;
    const hasRef = data.contexto_ref !== undefined;

    if (hasTipo !== hasRef) {
      ctx.addIssue({
        code: 'custom',
        message: 'contexto_tipo e contexto_ref devem ser atualizados juntos',
      });
    }

    if (
      data.contexto_tipo !== undefined &&
      data.contexto_ref !== undefined &&
      data.contexto_tipo !== null &&
      data.contexto_ref === null
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'contexto_ref é obrigatório quando contexto_tipo está definido',
      });
    }

    if (
      data.contexto_tipo !== undefined &&
      data.contexto_ref !== undefined &&
      data.contexto_tipo === null &&
      data.contexto_ref !== null
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'contexto_tipo é obrigatório quando contexto_ref está definido',
      });
    }
  });

export const formVersionParamSchema = z.object({
  templateId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export type CreateFormVersionSchema = z.infer<typeof createFormVersionSchema>;
export type UpdateFormVersionSchema = z.infer<typeof updateFormVersionSchema>;
