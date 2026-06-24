import { z } from 'zod';
import { EVENTO_DURACAO_TIPO_VALUES } from '../../eventos/enum/index.js';
import { createReceitaParcelaSchema } from '../../financeiro/schemas/receita_schema.js';

const dateField = z.coerce.date();

const moneySchema = z.coerce
  .number()
  .positive('Valor deve ser maior que zero')
  .refine((value) => Number.isFinite(value), { message: 'Valor inválido' });

export const aprovarOrcamentoSchema = z
  .object({
    data_inicio: dateField,
    data_fim: dateField,
    nome: z.string().trim().min(1, 'Nome do evento é obrigatório').optional(),
    descricao: z.string().trim().nullable().optional(),
    duracao_tipo: z.enum(EVENTO_DURACAO_TIPO_VALUES).nullable().optional(),
    valor_total: moneySchema.optional(),
    parcelas: z.array(createReceitaParcelaSchema).min(1).optional(),
  })
  .refine((data) => data.data_fim >= data.data_inicio, {
    message: 'data_fim deve ser igual ou posterior a data_inicio',
    path: ['data_fim'],
  });

export type AprovarOrcamentoSchema = z.infer<typeof aprovarOrcamentoSchema>;
