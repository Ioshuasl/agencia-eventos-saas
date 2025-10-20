import { z } from 'zod';
import { EventoStatusEnum } from '../enum/EventoStatusEnum'; // TODO: Ajuste o caminho

const itemEventoSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number().positive({ message: 'A quantidade deve ser maior que zero.' }),
  valor_unitario: z.number().nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

const stringToNull = z.preprocess((val) => (val === "" ? null : val), z.string().nullable());
const numberToNull = z.preprocess(
  (val) => (val === "" || val === null || (typeof val === 'number' && isNaN(val)) ? null : Number(val)),
  z.number().nullable()
);

export const eventoSchema = z.object({
  codigo: stringToNull.optional(),
  cliente_id: z.number().positive({ message: 'Selecione um cliente.' }),
  usuario_id: z.number().positive({ message: 'Selecione um usuário responsável.' }),
  status: z.enum(EventoStatusEnum).default(EventoStatusEnum.Orcamento),


  data: z.string().min(1, { message: 'A data principal do evento é obrigatória.' }),
  data_inicio: z.string().min(1, { message: 'A data de início é obrigatória.' }),
  data_fim: stringToNull.optional(), // Permite string vazia -> null

  tipo_evento: z.string().min(1, { message: 'O tipo de evento é obrigatório.' }),
  valor: z.number().positive({ message: 'O valor total deve ser maior que zero.' }),
  itens: z.array(itemEventoSchema).optional(),
  valor_recebido: z.number().nonnegative().optional().nullable(),
  previsao_recebimento: stringToNull.optional(), // Permite string vazia -> null
  valor_promotoras: numberToNull.optional(),
  previsao_pagamento: stringToNull.optional(), // Permite string vazia -> null
  lucro: numberToNull.optional(),
});

export type EventoFormData = z.infer<typeof eventoSchema>; // Agora tem datas como string | null
export type ItemEventoFormData = z.infer<typeof itemEventoSchema>;