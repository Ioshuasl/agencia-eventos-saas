import { z } from 'zod';
import { eventoIdParamSchema } from './update_evento_schema.js';

export const finalizarEventoSchema = z.object({}).optional();

export type FinalizarEventoSchema = z.infer<typeof finalizarEventoSchema>;

export { eventoIdParamSchema };
