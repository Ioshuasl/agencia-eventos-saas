import { z } from 'zod';
import { submitFormResponseSchema } from './submit_form_response_schema.js';

export const updateFormResponseParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

/** Mesmo contrato do submit — edição bloqueada por regra de negócio (RF039). */
export const updateFormResponseSchema = submitFormResponseSchema;

export type UpdateFormResponseParamsSchema = z.infer<typeof updateFormResponseParamsSchema>;
export type UpdateFormResponseSchema = z.infer<typeof updateFormResponseSchema>;
