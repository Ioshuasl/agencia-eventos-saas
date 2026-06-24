import { z } from 'zod';

const dateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida — use YYYY-MM-DD');

export const appOperacionalQuerySchema = z
  .object({
    data: dateSchema.optional(),
    de: dateSchema.optional(),
    ate: dateSchema.optional(),
  })
  .refine(
    (query) => {
      if (query.de && query.ate) {
        return query.ate >= query.de;
      }
      return true;
    },
    { message: 'ate deve ser igual ou posterior a de', path: ['ate'] },
  );

export type AppOperacionalQuerySchema = z.infer<typeof appOperacionalQuerySchema>;
