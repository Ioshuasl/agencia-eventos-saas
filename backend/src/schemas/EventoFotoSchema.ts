import { z } from 'zod';

export const uploadFotoSchema = z.object({
    params: z.object({
        eventoId: z.string().regex(/^\d+$/, { message: "O ID do evento deve ser um número." }).transform(Number),
    }),
});