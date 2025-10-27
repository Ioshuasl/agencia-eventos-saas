import { z } from 'zod';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';

const stringToNull = z.preprocess((val) => (val === "" ? null : val), z.string().nullable());
const numberToNull = z.preprocess(
  (val) => (val === "" || val === null || (typeof val === 'number' && isNaN(val)) ? null : Number(val)),
  z.number().nullable()
);


const itemEventoSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number({ message: "A quantidade deve ser um número."})
    .positive({ message: 'A quantidade deve ser maior que zero.' }),
  valor_unitario: z.number({ message: "O valor deve ser um número."})
    .nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

// NOVO: Schema para o item no useFieldArray "fornecedores"
const fornecedorSchema = z.object({
  fornecedor_id: z.number().positive({ message: "Selecione um fornecedor." }),
  valor: numberToNull.optional(), // O valor (custo) é opcional
  item_descricao: stringToNull.optional(), // A descrição do serviço é opcional
});


// --- (INÍCIO DA REFATORAÇÃO) ---

// NOVO: Schema para a diária (aninhado dentro de promotora)
const diariaSchema = z.object({
  // O input type="date" retorna uma string "YYYY-MM-DD"
  data_trabalho: z.string().min(1, { message: "A data da diária é obrigatória." }), 
  cache_dia: z.preprocess(
    (val) => (val === "" || val === null ? null : Number(val)),
    z.number({ message: "O cachê deve ser um número." })
      .nonnegative({ message: "O cachê não pode ser negativo." })
      .nullable()
  ),
});

// Schema para o item no useFieldArray "promotoras" (ATUALIZADO)
const promotoraSchema = z.object({
  promotora_id: z.number().positive({ message: "Selecione uma promotora." }),
  // O campo 'valor' foi substituído pelo array 'diarias'
  diarias: z.array(diariaSchema)
    .min(1, { message: "A promotora deve ter pelo menos uma diária." }),
});

// --- (FIM DA REFATORAÇÃO) ---


// =======================================================
// Schema Principal (Atualizado)
// =======================================================

export const eventoSchema = z.object({
  codigo: stringToNull.optional(),
  cliente_id: z.number({ message: "Selecione um cliente." })
    .positive({ message: 'Selecione um cliente.' }),
  usuario_id: z.number({ message: "Selecione um usuário responsável." })
    .positive({ message: 'Selecione um usuário responsável.' }),
  status: z.nativeEnum(EventoStatusEnum).default(EventoStatusEnum.Orcamento),

  data: z.string().min(1, { message: 'A data principal do evento é obrigatória.' }),
  data_inicio: z.string().min(1, { message: 'A data de início é obrigatória.' }),
  data_fim: stringToNull.optional(), // Permite string vazia -> null

  tipo_evento: z.string().min(1, { message: 'O tipo de evento é obrigatório.' }),
  
  // Usamos o 'numberToNull' para o valor principal para permitir campo vazio
  valor: z.preprocess(
    (val) => (val === "" || val === null ? null : Number(val)),
    z.number({ message: "O valor total é obrigatório."})
      .positive({ message: 'O valor total deve ser maior que zero.' })
  ),
  
  // Array de itens (existente)
  itens: z.array(itemEventoSchema).optional(),

  // Campos de Valores
  valor_recebido: numberToNull.optional(), // Ajustado para numberToNull
  previsao_recebimento: stringToNull.optional(),
  valor_promotoras: numberToNull.optional(),
  previsao_pagamento: stringToNull.optional(),
  lucro: numberToNull.optional(),

  // --- NOSSAS ADIÇÕES ---
  promotoras: z.array(promotoraSchema).optional(), // <-- Agora usa o schema atualizado
  fornecedores: z.array(fornecedorSchema).optional(),
});

// =======================================================
// Types (Atualizados)
// =======================================================

export type EventoFormData = z.infer<typeof eventoSchema>;
export type ItemEventoFormData = z.infer<typeof itemEventoSchema>;
export type PromotoraFormData = z.infer<typeof promotoraSchema>; // <-- Tipo atualizado
export type DiariaFormData = z.infer<typeof diariaSchema>; // NOVO
export type FornecedorFormData = z.infer<typeof fornecedorSchema>;