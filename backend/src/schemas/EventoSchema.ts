import { z } from 'zod';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';

// Regex para validar formato de hora (HH:mm ou HH:mm:ss)
const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;

const zodDateUTC = z.preprocess((val) => {
  if (typeof val === 'string' && val.trim().length > 0) {
    // Se não tem 'Z' e não tem indicação de fuso (+ ou -), adiciona Z
    if (!val.includes('Z') && !val.includes('+') && !val.match(/-\d{2}:\d{2}$/)) {
      return new Date(`${val}Z`);
    }
  }
  // Se já for data ou tiver fuso, deixa o padrão agir
  return val;
}, z.coerce.date());

const itemEventoSchema = z.object({
  id: z.number().optional(),
  data: z.string({ message: 'A data do item é obrigatória.' })
    .nullable() 
    .optional(),
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number({ message: 'A quantidade deve ser um número.' })
    .positive({ message: 'A quantidade deve ser maior que zero.' }),
  valor_unitario: z.number({ message: 'O valor unitário deve ser um número.' })
    .nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

// Schema para a diária de uma promotora (Mantido)
const diariaSchema = z.object({
  id: z.number().optional(),
  data_trabalho: z.coerce.date({ message: 'A data de trabalho é obrigatória ou está em formato inválido.' }),
  cache_dia: z.number({ message: 'O cachê do dia deve ser um número.' })
    .nonnegative({ message: 'O cachê do dia não pode ser negativo.' }),

  horario_inicio_previsto: z.string({ message: 'O horário de início previsto é obrigatório.' })
    .regex(timeRegex, { message: 'Formato de hora inválido (Use HH:mm).' }),

  horario_fim_previsto: z.string({ message: 'O horário de fim previsto é obrigatório.' })
    .regex(timeRegex, { message: 'Formato de hora inválido (Use HH:mm).' }),

  permite_intervalo: z.boolean().optional().default(true), // Padrão true se não vier

  tempo_intervalo_minutos: z.number()
    .nonnegative({ message: 'O tempo de intervalo não pode ser negativo.' })
    .nullable()
    .optional(),

  horario_entrada: z.coerce.date().nullable().optional(),
  horario_saida: z.coerce.date().nullable().optional(),
  horas_trabalhadas: z.number().nullable().optional(),
  descricao_gasto_extra: z.string().nullable().optional(),
  valor_gasto_extra: z.number({ message: 'O valor do gasto extra deve ser um número.' })
    .nonnegative({ message: 'O valor do gasto extra não pode ser negativo.' }).optional(),
  descricao_desconto: z.string().nullable().optional(),
  valor_desconto: z.number({ message: 'O valor do desconto deve ser um número.' })
    .nonnegative({ message: 'O valor do desconto não pode ser negativo.' }).optional(),
});

// Schema para a promotora e suas diárias (Mantido)
const promotoraSchema = z.object({
  promotora_id: z.number({ message: 'O ID da promotora deve ser um número.' })
    .positive({ message: 'O ID da promotora é obrigatório.' }),
  diarias: z.array(diariaSchema)
    .min(1, { message: 'Pelo menos uma diária é necessária por promotora.' }),
});


const itemEntregaFornecedorSchema = z.object({
  id: z.number().optional(),
  nome_produto: z.string().min(1, { message: 'O nome do produto é obrigatório.' }),
  data_hora_entrega: z.coerce.date({ message: 'A data e hora de entrega é obrigatória ou inválida.' }),
  entregue: z.boolean().optional().default(false),
});


const fornecedorEventoSchema = z.object({
  fornecedor_id: z.number({ message: 'O ID do fornecedor deve ser um número.' })
    .positive({ message: 'O ID do fornecedor é obrigatório.' }),
  valor: z.number({ message: 'O valor do fornecedor deve ser um número.' })
    .nonnegative({ message: 'O valor não pode ser negativo.' }),
  data_previsao_pagamento: z.coerce.date().nullable().optional(),

  itens_entrega: z.array(itemEntregaFornecedorSchema).optional(),
});

// Schema principal para o CORPO (body) da criação de um Evento
const createEventoBodySchema = z.object({
  cliente_id: z.number({ message: 'O ID do cliente deve ser um número.' })
    .positive({ message: 'O ID do cliente é obrigatório.' }),
  usuario_id: z.number({ message: 'O ID do usuário deve ser um número.' })
    .positive({ message: 'O ID do usuário é obrigatório.' }),
  status: z.nativeEnum(EventoStatusEnum, { message: 'O status fornecido é inválido.' }).optional(),
  data: z.coerce.date({ message: 'A data do evento é obrigatória ou está em formato inválido.' }),

  data_inicio: zodDateUTC,
  data_fim: zodDateUTC.optional().nullable(),

  tipo_evento_id: z.number({ message: 'O ID do tipo de evento deve ser um número.' })
    .positive({ message: 'O ID do tipo de evento é obrigatório.' }),

  valor: z.number({ message: 'O valor total deve ser um número.' })
    .nonnegative({ message: 'O valor total não pode ser negativo.' }),

  itens: z.array(itemEventoSchema).optional(),
  promotoras: z.array(promotoraSchema).optional(),
  fornecedores: z.array(fornecedorEventoSchema).optional(),

  codigo: z.string().optional().nullable(),
  previsao_recebimento: z.coerce.date().optional().nullable(),
  lucro: z.number().optional().nullable(),
});

// Schema para a rota de CRIAÇÃO (POST /eventos)
export const createEventoSchema = z.object({
  body: createEventoBodySchema,
});

// Schema para a rota de ATUALIZAÇÃO (PUT /eventos/:id)
export const updateEventoSchema = z.object({
  params: z.object({
    id: z.string()
      .regex(/^\d+$/, { message: "O ID do evento na URL deve ser um número." })
      .transform(Number),
  }),
  // Reutiliza o schema do body (já atualizado) e torna os campos opcionais
  body: createEventoBodySchema.partial(),
});