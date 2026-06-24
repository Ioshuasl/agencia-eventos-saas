import { z } from 'zod';

const moneyField = z.coerce
  .number({ message: 'custo inválido' })
  .nonnegative('custo deve ser zero ou positivo');

const descricaoField = z.string().trim().min(1, 'descricao é obrigatória').max(500);
const rotaEntregaField = z.string().trim().min(1).max(500).nullable().optional();
const areaField = z.string().trim().min(1).max(255).nullable().optional();

export const createEventoFornecedorSchema = z.object({
  fornecedor_id: z.coerce.number().int().positive(),
  descricao: descricaoField,
  custo: moneyField,
  rota_entrega: rotaEntregaField,
  area: areaField,
});

export const updateEventoFornecedorSchema = z
  .object({
    fornecedor_id: z.coerce.number().int().positive().optional(),
    descricao: descricaoField.optional(),
    custo: moneyField.optional(),
    rota_entrega: rotaEntregaField,
    area: areaField,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

export const eventoFornecedorIdParamSchema = z.object({
  eventoId: z.coerce.number().int().positive(),
  id: z.coerce.number().int().positive(),
});

export type CreateEventoFornecedorSchema = z.infer<typeof createEventoFornecedorSchema>;
export type UpdateEventoFornecedorSchema = z.infer<typeof updateEventoFornecedorSchema>;
