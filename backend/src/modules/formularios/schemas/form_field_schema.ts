import { z } from 'zod';
import { FORM_FIELD_TIPO_VALUES } from '../enum/index.js';

export const formFieldInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Label do campo é obrigatório')
    .max(255, 'Label deve ter no máximo 255 caracteres'),
  tipo: z.enum(FORM_FIELD_TIPO_VALUES),
  obrigatorio: z.boolean().optional().default(false),
  ordem: z.coerce.number().int().nonnegative('Ordem deve ser zero ou positiva'),
});

export type FormFieldInputSchema = z.infer<typeof formFieldInputSchema>;
