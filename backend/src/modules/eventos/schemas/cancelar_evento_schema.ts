import { z } from 'zod';
import { eventoIdParamSchema } from './update_evento_schema.js';

export const cancelarEventoSchema = z.object({
  motivo: z.string().trim().min(1).max(500).optional(),
});

export type CancelarEventoSchema = z.infer<typeof cancelarEventoSchema>;

export { eventoIdParamSchema };
