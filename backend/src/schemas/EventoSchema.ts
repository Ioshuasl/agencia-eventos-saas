import { z } from 'zod';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';

// Schema para um item individual do evento/orçamento
const itemEventoSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number().positive({ message: 'A quantidade deve ser maior que zero.' }),
  valor_unitario: z.number().nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

// Schema para o corpo da requisição de criação de um evento (que pode ser um orçamento)
const createEventoBodySchema = z.object({
  cliente_id: z.number().positive({ message: 'O ID do cliente é obrigatório.' }),
  usuario_id: z.number().positive({ message: 'O ID do usuário é obrigatório.' }),
  status: z.enum(EventoStatusEnum).optional(), // Opcional, o controller definirá 'orçamento' como padrão
  data: z.coerce.date({ message: 'A data deve estar em um formato válido.' }),
  data_inicio: z.coerce.date(),
  data_fim: z.coerce.date().optional().nullable(),
  tipo_evento: z.string().min(1, { message: 'O tipo de evento é obrigatório.' }),
  valor: z.number().nonnegative({ message: 'O valor total não pode ser negativo.' }),
  
  // O array de itens agora faz parte da criação/atualização do evento
  itens: z.array(itemEventoSchema).optional(),

  // Outros campos opcionais
  codigo: z.string().optional().nullable(),
  valor_recebido: z.number().nonnegative().optional().nullable(),
  previsao_recebimento: z.coerce.date().optional().nullable(),
  valor_promotoras: z.number().nonnegative().optional().nullable(),
  previsao_pagamento: z.coerce.date().optional().nullable(),
  lucro: z.number().optional().nullable(),
});

export const createEventoSchema = z.object({
  body: createEventoBodySchema,
});

export const updateEventoSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, { message: "O ID do evento deve ser um número." }).transform(Number),
  }),
  // .partial() permite que todos os campos, inclusive o array 'itens', sejam opcionais na atualização
  body: createEventoBodySchema.partial(),
});