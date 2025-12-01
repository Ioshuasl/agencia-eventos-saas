import { z } from 'zod';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';

const stringToNull = z.preprocess((val) => (val === "" ? null : val), z.string().nullable());
const numberToNull = z.preprocess(
  (val) => (val === "" || val === null || (typeof val === 'number' && isNaN(val)) ? null : Number(val)),
  z.number().nullable()
);

const itemEntregaFornecedorSchema = z.object({
  id: z.number().optional(), 
  nome_produto: z.string().min(1, { message: 'O nome do produto é obrigatório.' }),
  data_hora_entrega: z.string().min(1, { message: 'Data/Hora de entrega obrigatória.' }),
  entregue: z.boolean().optional().default(false),
});

const itemEventoSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number({ message: "A quantidade deve ser um número."})
    .positive({ message: 'A quantidade deve ser maior que zero.' }),
  
  // --- ALTERADO AQUI ---
  valor_unitario: z.preprocess(
    (val) => (val === "" || val === null ? null : Number(val)),
    z.number({ message: "O valor unitário deve ser um número." })
      .positive({ message: 'O valor unitário deve ser maior que zero.' })
      .nullable() // Permite null na tipagem
      .refine((val) => val !== null, { message: "O valor unitário é obrigatório." }) // Bloqueia null na validação
  ),
});

const fornecedorSchema = z.object({
  fornecedor_id: z.number().positive({ message: "Selecione um fornecedor." }),
  valor: numberToNull.optional(), 
  data_previsao_pagamento: stringToNull.optional(),
  itens_entrega: z.array(itemEntregaFornecedorSchema).optional(),
});

const diariaSchema = z.object({
  data_trabalho: z.string().min(1, { message: "A data da diária é obrigatória." }), 
  cache_dia: z.preprocess(
    (val) => (val === "" || val === null ? null : Number(val)),
    z.number({ message: "O cachê deve ser um número." })
      .nonnegative({ message: "O cachê não pode ser negativo." })
      .nullable()
  ),
});

const promotoraSchema = z.object({
  promotora_id: z.number().positive({ message: "Selecione uma promotora." }),
  data_pagamento: stringToNull.optional(),
  diarias: z.array(diariaSchema)
    .min(1, { message: "A promotora deve ter pelo menos uma diária." }),
});

export const eventoSchema = z.object({
  codigo: stringToNull.optional(),
  cliente_id: z.number({ message: "Selecione um cliente." })
    .positive({ message: 'Selecione um cliente.' }),
  usuario_id: z.number({ message: "Selecione um usuário responsável." })
    .positive({ message: 'Selecione um usuário responsável.' }),
  status: z.nativeEnum(EventoStatusEnum).default(EventoStatusEnum.Orcamento),

  data: z.string().min(1, { message: 'A data principal do evento é obrigatória.' }),
  data_inicio: z.string().min(1, { message: 'A data de início é obrigatória.' }),
  data_fim: stringToNull.optional(),
  tipo_evento_id: z.number({ message: 'Selecione um tipo de evento.' })
    .positive({ message: 'Selecione um tipo de evento.' }),
  
  // --- ALTERADO AQUI ---
  valor: z.preprocess(
    (val) => (val === "" || val === null ? null : Number(val)),
    z.number({ message: "O valor total deve ser um número."})
      .positive({ message: 'O valor total deve ser maior que zero.' })
      .nullable() // Permite null na tipagem
      .refine((val) => val !== null, { message: "O valor total é obrigatório." }) // Bloqueia null na validação
  ),
  
  itens: z.array(itemEventoSchema).optional(),

  previsao_recebimento: stringToNull.optional(),
  lucro: numberToNull.optional(),
  promotoras: z.array(promotoraSchema).optional(),
  fornecedores: z.array(fornecedorSchema).optional(),
});

export type EventoFormData = z.infer<typeof eventoSchema>;
export type ItemEventoFormData = z.infer<typeof itemEventoSchema>;
export type PromotoraFormData = z.infer<typeof promotoraSchema>;
export type DiariaFormData = z.infer<typeof diariaSchema>;
export type FornecedorFormData = z.infer<typeof fornecedorSchema>;