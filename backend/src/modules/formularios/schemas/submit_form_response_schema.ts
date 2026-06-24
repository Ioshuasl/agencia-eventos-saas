import { z } from 'zod';

const formResponseItemSchema = z
  .object({
    field_id: z.number().int().positive(),
    valor_texto: z.string().nullable().optional(),
    valor_numero: z.number().nullable().optional(),
    valor_data: z.string().date().nullable().optional(),
    valor_booleano: z.boolean().nullable().optional(),
    valor_imagem_url: z.string().max(512).nullable().optional(),
  })
  .refine(
    (item) =>
      item.valor_texto != null ||
      item.valor_numero != null ||
      item.valor_data != null ||
      item.valor_booleano != null ||
      item.valor_imagem_url != null,
    { message: 'Cada item deve ter ao menos um valor preenchido' },
  );

export const submitFormResponseSchema = z.object({
  form_version_id: z.number().int().positive(),
  evento_id: z.number().int().positive(),
  diaria_id: z.number().int().positive().nullable().optional(),
  ponto_id: z.number().int().positive().nullable().optional(),
  itens: z.array(formResponseItemSchema).min(1),
});

export type SubmitFormResponseSchema = z.infer<typeof submitFormResponseSchema>;
