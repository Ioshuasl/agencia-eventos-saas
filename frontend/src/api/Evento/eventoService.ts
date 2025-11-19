import api from '../api';
import { type EventoInterface } from '../../types/Evento/EventoInterface'; 
import type { ItemEventoInterface } from '../../types/Evento/ItemEventoInterface';
import { type EventoFilterState } from '@/pages/Admin/Eventos/components/EventoFilters'; // Ajuste o caminho se necessário


export type PaginationInfo = {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
};

export type GetEventoByIdResponse = {
  evento: EventoInterface;
  fotoPagination: PaginationInfo; 
};

type ItemEventoCreationPayload = Omit<ItemEventoInterface, 'id' | 'evento_id' | 'valor_total'> & {
    valor_unitario: number; 
};

type EventoDiariaPayload = {
  data_trabalho: string;
  cache_dia: number;
};

type EventoPromotoraPayload = {
  promotora_id: number;
  diarias: EventoDiariaPayload[]; 
};

type ItemEntregaPayload = {
  id?: number;
  nome_produto: string;
  data_hora_entrega: string; // Será uma string ISO UTC
  entregue?: boolean;
};

type EventoFornecedorPayload = {
  fornecedor_id: number;
  valor: number | null; 
  data_previsao_pagamento: string | null; 
  itens_entrega?: ItemEntregaPayload[];
};

export type EventoApiPayload = Omit<EventoInterface, 
  'id' | 'cliente' | 'usuario' | 'itens' | 
  'detalhesPromotoras' | 'detalhesFornecedores' | 
  'registros_ponto' | 'fotos' |
  'tipo_evento' |
  'codigo'
> & {

  valor: number; 
  valor_recebido?: number | null; 
  valor_promotoras?: number | null; 
  lucro?: number | null; 
  itens?: ItemEventoCreationPayload[];
  promotoras?: EventoPromotoraPayload[]; 
  fornecedores?: EventoFornecedorPayload[];
  
};

type EventoListCliente = { id: number; nome_fantasia: string; };
type EventoListTipo = { id: number; nome: string; };
type EventoListPromotora = { promotora: { id: number; nome: string; } };
type EventoListFornecedor = { fornecedor: { id: number; nome: string; } };

export type EventoListItem = {
  id: number;
  codigo: string | null;
  data_inicio: string;
  cliente: EventoListCliente;
  tipo_evento: EventoListTipo;
  detalhesPromotoras: EventoListPromotora[];
  detalhesFornecedores: EventoListFornecedor[];
};

/**
 * Busca a lista de eventos com base em filtros.
 * @param filters Objeto contendo os filtros (status, clienteId, tipoEventoId, datas)
 */
export const getEventos = async (filters: EventoFilterState): Promise<EventoInterface[]> => {
  // Constrói os parâmetros de consulta apenas com os filtros preenchidos
  const params: Record<string, any> = {};

  if (filters.status && filters.status !== 'all') {
    params.status = filters.status;
  }
  if (filters.clienteId && filters.clienteId !== 'all') {
    params.clienteId = filters.clienteId;
  }
  if (filters.tipoEventoId && filters.tipoEventoId !== 'all') {
    params.tipoEventoId = filters.tipoEventoId;
  }
  if (filters.dataInicio) {
    params.dataInicio = filters.dataInicio;
  }
  if (filters.dataFim) {
    params.dataFim = filters.dataFim;
  }

  const response = await api.get('/eventos', { params });
  console.log(response.data);
  return response.data;
};

export const getOrcamentos = async (): Promise<EventoInterface[]> => {
  const response = await api.get('/orcamentos');
  console.log(response.data);
  return response.data;
};

/**
 * Busca a lista otimizada de eventos com nomes aninhados (Cliente, Promotoras, Fornecedores).
 * Rota: GET /api/eventos/list
 */
export const getEventosList = async (): Promise<EventoListItem[]> => {
  const response = await api.get('/eventos/list');
  return response.data;
};

export const getEventoById = async (
    id: number, 
    page?: number,
    pageSize?: number
): Promise<GetEventoByIdResponse> => {
  const params: { page?: number; pageSize?: number } = {};
  if (page) params.page = page;
  if (pageSize) params.pageSize = pageSize;

  const response = await api.get(`/eventos/${id}`, { params: params }); 
  console.log("Resposta getEventoById:", response.data); 
  return response.data; 
};


export const createEvento = async (data: EventoApiPayload): Promise<EventoInterface> => {
  const response = await api.post('/eventos', data);
  return response.data; 
};

export const updateEvento = async (id: number, data: Partial<EventoApiPayload>): Promise<EventoInterface> => {
  const response = await api.put(`/eventos/${id}`, data);
  return response.data; 
};

/**
 * Rota: PUT /api/eventos/:id/aprovar
 * Aprova o evento (muda status) e gera o lançamento financeiro 'a receber'.
 */
export const aprovarEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.put(`/eventos/${id}/aprovar`, {}); 
  return response.data;
};

/**
 * Finaliza o evento (muda status) e gera os lançamentos financeiros 'a pagar' para 
 * promotoras e fornecedores.
 * Rota: PUT /api/eventos/:id/finalizar
 */
export const finalizarEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.put(`/eventos/${id}/finalizar`, {}); 
  return response.data;
};

export const deleteEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/eventos/${id}`);
  return response.data;
};