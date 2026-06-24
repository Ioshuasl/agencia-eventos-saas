import { z } from 'zod';

import { checklistItemInputSchema } from './checklist_item_schema.js';



const nomeSchema = z

  .string()

  .trim()

  .min(1, 'Nome é obrigatório')

  .max(255, 'Nome deve ter no máximo 255 caracteres');



export const createChecklistSchema = z.object({

  evento_id: z.coerce.number().int().positive(),

  nome: nomeSchema,

  itens: z.array(checklistItemInputSchema).optional(),

});



export const updateChecklistSchema = z

  .object({

    nome: nomeSchema.optional(),

  })

  .refine((data) => Object.keys(data).length > 0, {

    message: 'Informe ao menos um campo para atualizar',

  });



export const listChecklistsQuerySchema = z.object({

  page: z.coerce.number().int().positive().optional(),

  limit: z.coerce.number().int().positive().max(100).optional(),

  evento_id: z.coerce.number().int().positive().optional(),

});



export const checklistIdParamSchema = z.object({

  id: z.coerce.number().int().positive(),

});



export const checklistNestedIdParamSchema = z.object({

  checklistId: z.coerce.number().int().positive(),

});



export type CreateChecklistSchema = z.infer<typeof createChecklistSchema>;

export type UpdateChecklistSchema = z.infer<typeof updateChecklistSchema>;

export type ListChecklistsQuerySchema = z.infer<typeof listChecklistsQuerySchema>;


