import { z } from 'zod';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';
import { TipoCampoEnum } from '../interfaces/TipoCampoEnum'; 

const itemEventoSchema = z.object({
  id: z.number().optional(), 
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number().positive({ message: 'A quantidade deve ser maior que zero.' }),
  valor_unitario: z.number().nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

const diariaSchema = z.object({
  id: z.number().optional(), 
  data_trabalho: z.coerce.date({ message: 'A data de trabalho é obrigatória.' }),
  cache_dia: z.number().nonnegative({ message: 'O cachê do dia não pode ser negativo.' }),
  
  horario_entrada: z.coerce.date().nullable().optional(),
  horario_saida: z.coerce.date().nullable().optional(),
  horas_trabalhadas: z.number().nullable().optional(),
  descricao_gasto_extra: z.string().nullable().optional(),
  valor_gasto_extra: z.number().nonnegative().optional(),
  descricao_desconto: z.string().nullable().optional(),
  valor_desconto: z.number().nonnegative().optional(),
});

const promotoraSchema = z.object({
  promotora_id: z.number().positive({ message: 'O ID da promotora é obrigatório.' }),
  diarias: z.array(diariaSchema).min(1, { message: 'Pelo menos uma diária é necessária por promotora.' }),
});

const campoFormularioSchema = z.object({
  id: z.number().optional(), // Opcional, usado em atualizações
  label: z.string().min(1, { message: 'O label do campo é obrigatório.' }),
  tipo_campo: z.nativeEnum(TipoCampoEnum, { message: 'Tipo de campo inválido.' }),
  obrigatorio: z.boolean().optional().default(false),
});

const formularioSchema = z.object({
  id: z.number().optional(),
  titulo: z.string().min(1, { message: 'O título do formulário é obrigatório.' }),
  descricao: z.string().nullable().optional(),
  campos: z.array(campoFormularioSchema).min(1, { message: 'O formulário deve ter pelo menos um campo.' }),
});

const createEventoBodySchema = z.object({
  cliente_id: z.number().positive({ message: 'O ID do cliente é obrigatório.' }),
  usuario_id: z.number().positive({ message: 'O ID do usuário é obrigatório.' }),
  status: z.nativeEnum(EventoStatusEnum).optional(),
  data: z.coerce.date({ message: 'A data deve estar em um formato válido.' }),
  data_inicio: z.coerce.date(),
  data_fim: z.coerce.date().optional().nullable(),
  tipo_evento: z.string().min(1, { message: 'O tipo de evento é obrigatório.' }),
  valor: z.number().nonnegative({ message: 'O valor total não pode ser negativo.' }),
  
  itens: z.array(itemEventoSchema).optional(),
  promotoras: z.array(promotoraSchema).optional(),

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
  body: createEventoBodySchema.partial(),
});