import { z } from 'zod';
import { EventoStatusEnum } from '../enum/EventoStatusEnum'; // TODO: Ajuste o caminho

// =======================================================
// Helpers (Os seus helpers existentes)
// =======================================================

const stringToNull = z.preprocess((val) => (val === "" ? null : val), z.string().nullable());
const numberToNull = z.preprocess(
  (val) => (val === "" || val === null || (typeof val === 'number' && isNaN(val)) ? null : Number(val)),
  z.number().nullable()
);
const numberRequired = z.preprocess(
  (val) => (val === "" || val === null ? undefined : Number(val)),
  z.number({ message: "Deve ser um número" })
);


// =======================================================
// Schemas dos Itens (Seus schemas existentes e os novos)
// =======================================================

const itemEventoSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição do item é obrigatória.' }),
  tipo_unidade: z.string().min(1, { message: 'O tipo de unidade é obrigatório.' }),
  quantidade: z.number().positive({ message: 'A quantidade deve ser maior que zero.' }),
  valor_unitario: z.number().nonnegative({ message: 'O valor unitário não pode ser negativo.' }),
});

// NOVO: Schema para o item no useFieldArray "promotoras"
const promotoraSchema = z.object({
  promotora_id: z.number().positive({ message: "Selecione uma promotora." }),
  valor: numberToNull.optional(), // O valor (cachê) é opcional
});

// NOVO: Schema para o item no useFieldArray "fornecedores"
const fornecedorSchema = z.object({
  fornecedor_id: z.number().positive({ message: "Selecione um fornecedor." }),
  valor: numberToNull.optional(), // O valor (custo) é opcional
  item_descricao: stringToNull.optional(), // A descrição do serviço é opcional
});


// =======================================================
// Schema Principal (Atualizado)
// =======================================================

export const eventoSchema = z.object({
  codigo: stringToNull.optional(),
  cliente_id: z.number().positive({ message: 'Selecione um cliente.' }),
  usuario_id: z.number().positive({ message: 'Selecione um usuário responsável.' }),
  status: z.nativeEnum(EventoStatusEnum).default(EventoStatusEnum.Orcamento), // Use nativeEnum para Enums TS

  data: z.string().min(1, { message: 'A data principal do evento é obrigatória.' }),
  data_inicio: z.string().min(1, { message: 'A data de início é obrigatória.' }),
  data_fim: stringToNull.optional(), // Permite string vazia -> null

  tipo_evento: z.string().min(1, { message: 'O tipo de evento é obrigatório.' }),
  valor: z.number().positive({ message: 'O valor total deve ser maior que zero.' }),
  
  // Array de itens (existente)
  itens: z.array(itemEventoSchema).optional(),

  // Campos de Valores
  valor_recebido: numberToNull.optional(), // Ajustado para numberToNull
  previsao_recebimento: stringToNull.optional(),
  valor_promotoras: numberToNull.optional(),
  previsao_pagamento: stringToNull.optional(),
  lucro: numberToNull.optional(),

  // --- NOSSAS ADIÇÕES ---
  // Devem ser 'optional()' pois podem não existir em um Orçamento
  promotoras: z.array(promotoraSchema).optional(),
  fornecedores: z.array(fornecedorSchema).optional(),
});

// =======================================================
// Types (Atualizados)
// =======================================================

export type EventoFormData = z.infer<typeof eventoSchema>;
export type ItemEventoFormData = z.infer<typeof itemEventoSchema>;
export type PromotoraFormData = z.infer<typeof promotoraSchema>; // NOVO
export type FornecedorFormData = z.infer<typeof fornecedorSchema>; // NOVO