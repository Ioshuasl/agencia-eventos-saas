import { z } from 'zod';



const descricaoSchema = z

  .string()

  .trim()

  .min(1, 'Descrição é obrigatória')

  .max(2000, 'Descrição deve ter no máximo 2000 caracteres');



export const checklistItemInputSchema = z.object({

  descricao: descricaoSchema,

});



export const createChecklistItemSchema = checklistItemInputSchema;



export const updateChecklistItemSchema = z

  .object({

    descricao: descricaoSchema.optional(),

  })

  .refine((data) => Object.keys(data).length > 0, {

    message: 'Informe ao menos um campo para atualizar',

  });



export const checklistItemIdParamSchema = z.object({

  checklistId: z.coerce.number().int().positive(),

  itemId: z.coerce.number().int().positive(),

});



export type CreateChecklistItemSchema = z.infer<typeof createChecklistItemSchema>;

export type UpdateChecklistItemSchema = z.infer<typeof updateChecklistItemSchema>;


