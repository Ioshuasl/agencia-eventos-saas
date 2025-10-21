import api from '../api';
import type { EventoInterface } from '../../types/Evento/EventoInterface';
import type { ItemEventoInterface } from '../../types/Evento/ItemEventoInterface';
import type { EventoPromotoraInterface } from '../../types/Evento/EventoPromotoraInterface'; // Necessária para addPromotora
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';

// Tipo para os dados de criação de um item de evento
type ItemEventoCreationPayload = Omit<ItemEventoInterface, 'id' | 'evento_id' | 'valor_total'>;

// Tipo para os dados de criação do evento, incluindo itens
// Omitimos 'id' e as associações que não são enviadas na criação
export type EventoCreationData = Omit<EventoInterface, 'id' | 'cliente' | 'itens' | 'promotoras' | 'fornecedores'> & {
  // Tornamos 'itens' opcional, mas se enviado, deve seguir o tipo correto
  itens?: ItemEventoCreationPayload[];
};

// Tipo para os dados de atualização (tudo opcional)
export type EventoUpdateData = Partial<Omit<EventoInterface, 'id' | 'cliente' | 'itens' | 'promotoras' | 'fornecedores'> & {
  itens?: ItemEventoCreationPayload[];
}>;

// Tipo para os dados ao associar uma promotora
type AssociacaoPromotoraPayload = {
  promotora_id: number;
  cache?: number | null;
  // Outros campos de EventoPromotora podem ser adicionados aqui se necessário
};

/**
 * Busca a lista de eventos, permitindo filtrar por status.
 * Requer autenticação e permissão 'evento:listar'.
 * @param status Opcional. Filtra os eventos pelo status (ex: 'orçamento', 'aprovado').
 * @returns Uma Promise que resolve com um array de eventos.
 */
export const getEventos = async (status?: EventoStatusEnum): Promise<EventoInterface[]> => {
  const response = await api.get('/eventos', { params: { status } });
  console.log("eventos", response.data)
  return response.data;
};

/**
 * Busca os dados detalhados de um evento específico pelo ID.
 * Requer autenticação e permissão 'evento:visualizar'.
 * @param id O ID do evento.
 * @returns Uma Promise que resolve com o objeto do evento completo.
 */
export const getEventoById = async (id: number): Promise<EventoInterface> => {
  const response = await api.get(`/eventos/${id}`);
  console.log(response.data)
  return response.data;
};

/**
 * Cria um novo evento (geralmente com status 'orçamento'), incluindo seus itens.
 * Requer autenticação e permissão 'evento:criar'.
 * @param data Os dados do novo evento e seus itens.
 * @returns Uma Promise que resolve com o objeto do evento recém-criado.
 */

export type EventoPromotoraPayload = {
  promotora_id: number;
  valor: number | null;
  // Adicione outros campos da tabela de associação (pivot) se houver
};

export type EventoFornecedorPayload = {
  fornecedor_id: number;
  valor: number | null;
  item_descricao: string | null;
  // Adicione outros campos da tabela de associação (pivot) se houver
};

export type EventoApiPayload = Omit<EventoInterface, 'id' | 'cliente' | 'itens' | 'promotoras' | 'fornecedores' | 'data' | 'data_inicio' | 'data_fim' | 'previsao_recebimento' | 'previsao_pagamento'> & {
  data_inicio: string; // Obrigatório como string
  data_fim?: string | null; // Opcional string ou null
  previsao_recebimento?: string | null;
  previsao_pagamento?: string | null;
  itens?: ItemEventoCreationPayload[];
  data: string;
  promotoras?: EventoPromotoraPayload[];
  fornecedores?: EventoFornecedorPayload[];
};

export const createEvento = async (data: EventoApiPayload): Promise<EventoInterface> => {
  const response = await api.post('/eventos', data);
  console.log(response)
  return response.data;
};

/**
 * Atualiza os dados de um evento existente, incluindo a sincronização de seus itens.
 * Usado também para "aprovar" um orçamento mudando seu status.
 * Requer autenticação e permissão 'evento:editar'.
 * @param id O ID do evento a ser atualizado.
 * @param data Os dados a serem modificados (campos opcionais).
 * @returns Uma Promise que resolve com o objeto do evento atualizado.
 */
export const updateEvento = async (id: number, data: Partial<EventoApiPayload>): Promise<EventoInterface> => {
  const response = await api.put(`/eventos/${id}`, data);
  return response.data;
};

/**
 * Deleta um evento do sistema.
 * Requer autenticação e permissão 'evento:deletar'.
 * @param id O ID do evento a ser deletado.
 * @returns Uma Promise que resolve com uma mensagem de sucesso.
 */
export const deleteEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/eventos/${id}`);
  return response.data;
};

/**
 * Associa uma promotora a um evento específico.
 * Requer autenticação e permissão 'evento:gerenciar_promotoras'.
 * @param eventoId O ID do evento.
 * @param data Os dados da associação (promotora_id, cache, etc.).
 * @returns Uma Promise que resolve com o objeto da associação criada (EventoPromotoraInterface).
 */
export const addPromotoraToEvento = async (eventoId: number, data: AssociacaoPromotoraPayload): Promise<EventoPromotoraInterface> => {
  const response = await api.post(`/eventos/${eventoId}/promotoras`, data);
  return response.data;
};

/**
 * Remove a associação de uma promotora de um evento específico.
 * Requer autenticação e permissão 'evento:gerenciar_promotoras'.
 * @param eventoId O ID do evento.
 * @param promotoraId O ID da promotora a ser removida.
 * @returns Uma Promise que resolve com uma mensagem de sucesso.
 */
export const removePromotoraFromEvento = async (eventoId: number, promotoraId: number): Promise<{ message: string }> => {
  const response = await api.delete(`/eventos/${eventoId}/promotoras/${promotoraId}`);
  return response.data;
};