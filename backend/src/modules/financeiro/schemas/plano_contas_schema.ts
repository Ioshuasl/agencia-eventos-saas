import { z } from 'zod';

import { PLANO_CONTAS_TIPO_VALUES } from '../enum/index.js';



const nomeSchema = z.string().trim().min(1, 'Nome é obrigatório').max(255);

const codigoSchema = z.string().trim().min(1).max(50).nullable();



export const createPlanoContasCategoriaSchema = z.object({

  nome: nomeSchema,

  tipo: z.enum(PLANO_CONTAS_TIPO_VALUES),

  codigo: codigoSchema.optional(),

  pai_id: z.coerce.number().int().positive().nullable().optional(),

  ativo: z.boolean().optional(),

});



export const updatePlanoContasCategoriaSchema = z

  .object({

    nome: nomeSchema.optional(),

    tipo: z.enum(PLANO_CONTAS_TIPO_VALUES).optional(),

    codigo: codigoSchema.optional(),

    pai_id: z.coerce.number().int().positive().nullable().optional(),

    ativo: z.boolean().optional(),

  })

  .refine((data) => Object.keys(data).length > 0, {

    message: 'Informe ao menos um campo para atualizar',

  });



export const listPlanoContasCategoriasQuerySchema = z.object({

  page: z.coerce.number().int().positive().optional(),

  limit: z.coerce.number().int().positive().max(100).optional(),

  tipo: z.enum(PLANO_CONTAS_TIPO_VALUES).optional(),

  ativo: z

    .enum(['true', 'false'])

    .optional()

    .transform((value) => (value === undefined ? undefined : value === 'true')),

  formato: z.enum(['flat', 'hierarquia']).optional().default('flat'),

});



export const planoContasCategoriaIdParamSchema = z.object({

  id: z.coerce.number().int().positive(),

});



export type CreatePlanoContasCategoriaSchema = z.infer<typeof createPlanoContasCategoriaSchema>;

export type UpdatePlanoContasCategoriaSchema = z.infer<typeof updatePlanoContasCategoriaSchema>;

export type ListPlanoContasCategoriasQuerySchema = z.infer<

  typeof listPlanoContasCategoriasQuerySchema

>;

