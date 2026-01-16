import { z } from 'zod';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';

// Regex para validar formato de hora (HH:mm ou HH:mm:ss)
const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;

const zodDateUTC = z.preprocess((val) => {
  if (typeof val === 'string' && val.trim().length > 0) {
    if (!val.includes('Z') && !val.includes('+') && !val.match(/-\d{2}:\d{2}$/)) {
      return new Date(`${val}Z`);
    }
  }
  return val;
}, z.coerce.date());

const itemEventoSchema = z.object({
  id: z.number().optional(),
  data: z.string().nullable().optional(),
  // Descrição agora opcional
  descricao: z.string().nullable().optional(),
  // Tipo unidade agora opcional
  tipo_unidade: z.string().nullable().optional(),
  uniforme_id: z.number().optional().nullable(),
  // Quantidade agora opcional
  quantidade: z.number().positive({ message: 'A quantidade deve ser maior que zero.' }).nullable().optional(),
  // Valor unitário continua obrigatório e não negativo
  valor_unitario: z.number().nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

// --- Schema da Diária ---
const diariaSchema = z.object({
  id: z.number().optional(),
  data_trabalho: z.coerce.date({ message: 'A data de trabalho é obrigatória.' }),
  cache_dia: z.number().nonnegative({ message: 'O cachê do dia não pode ser negativo.' }),
  horario_inicio_previsto: z.string({ message: 'O horário de início é obrigatório.' })
    .regex(timeRegex, { message: 'Formato inválido (HH:mm).' }),
  horario_fim_previsto: z.string({ message: 'O horário de fim é obrigatório.' })
    .regex(timeRegex, { message: 'Formato inválido (HH:mm).' }),
  permite_intervalo: z.boolean().optional().default(true),
  tempo_intervalo_minutos: z.number().nonnegative().nullable().optional(),
  horario_entrada: z.coerce.date().nullable().optional(),
  horario_saida: z.coerce.date().nullable().optional(),
});

// --- Schema de Associação de Promotora ---
const promotoraSchema = z.object({
  promotora_id: z.number().positive({ message: 'O ID da promotora é obrigatório.' }),
  uniforme_id: z.number().optional().nullable(),
  data_pagamento: z.coerce.date().nullable().optional(),
  diarias: z.array(diariaSchema).min(1, { message: 'É necessária pelo menos uma diária.' }),
});

const itemEntregaFornecedorSchema = z.object({
  id: z.number().optional(),
  nome_produto: z.string().min(1, { message: 'Nome do produto obrigatório.' }),
  data_hora_entrega: z.coerce.date(),
  entregue: z.boolean().optional().default(false),
});

const fornecedorEventoSchema = z.object({
  fornecedor_id: z.number().positive(),
  valor: z.number().nonnegative(),
  data_previsao_pagamento: z.coerce.date().nullable().optional(),
  itens_entrega: z.array(itemEntregaFornecedorSchema).optional(),
  observacao: z.string().nullable().optional(),
});

// --- Schema Principal ---
const createEventoBodySchema = z.object({
  cliente_id: z.number().positive(),
  // Usuario ID agora opcional
  usuario_id: z.number().positive().nullable().optional(),
  status: z.nativeEnum(EventoStatusEnum).optional(),
  data: z.coerce.date(),
  // Data inicio agora opcional
  data_inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de data inválido (AAAA-MM-DD)").nullable().optional(),
  data_fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  // Tipo evento ID agora opcional
  tipo_evento_id: z.number().positive().nullable().optional(),
  valor: z.number().nonnegative(),
  
  itens: z.array(itemEventoSchema).optional(),
  promotoras: z.array(promotoraSchema).optional(),
  fornecedores: z.array(fornecedorEventoSchema).optional(),

  codigo: z.string().optional().nullable(),
  previsao_recebimento: z.coerce.date().optional().nullable(),
  lucro: z.number().optional().nullable(),

  manter_valor_manual: z.boolean().optional().default(false),
  
  link_localizacao: z.string().optional().nullable(),
  local_evento: z.string().max(255).optional().nullable(),
  cidade_evento: z.string().max(100).optional().nullable(),
  uf_evento: z.string().optional().nullable(),

  observacoes: z.string().optional().nullable(),
});

export const createEventoSchema = z.object({
  body: createEventoBodySchema,
});

export const updateEventoSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/).transform(Number),
  }),
  body: createEventoBodySchema.partial(),
});