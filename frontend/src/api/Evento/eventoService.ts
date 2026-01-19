// services/Evento/eventoService.ts

import api from '../api';
import { type EventoInterface } from '../../types/Evento/EventoInterface'; 
import { type EventoFilterState } from '@/pages/Admin/Eventos/components/EventoFilters';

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

// Item agora tem campos opcionais
type ItemEventoCreationPayload = {
    id?: number;
    descricao?: string | null;
    tipo_unidade?: string | null;
    quantidade?: number | null;
    valor_unitario: number; 
    uniforme_id?: number | null;
    data?: string | null;
};

type EventoDiariaPayload = {
  data_trabalho: string;
  cache_dia: number;
  horario_inicio_previsto: string;
  horario_fim_previsto: string;
  permite_intervalo: boolean;
  tempo_intervalo_minutos?: number | null;
};

type EventoPromotoraPayload = {
  promotora_id: number;
  uniforme_id?: number | null;
  diarias: EventoDiariaPayload[]; 
};

type ItemEntregaPayload = {
  id?: number;
  nome_produto: string;
  data_hora_entrega: string;
  entregue?: boolean;
};

type EventoFornecedorPayload = {
  fornecedor_id: number;
  valor: number | null; 
  data_previsao_pagamento: string | null; 
  observacao?: string | null;
  itens_entrega?: ItemEntregaPayload[];
};

export type EventoApiPayload = Omit<EventoInterface, 
  'id' | 'cliente' | 'usuario' | 'itens' | 
  'detalhesPromotoras' | 'detalhesFornecedores' | 
  'registros_ponto' | 'fotos' |
  'tipo_evento' |
  'codigo'
> & {
  manter_valor_manual?: boolean;
  valor: number; 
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
  data_inicio: string | null; // Pode vir nulo agora
  cliente: EventoListCliente;
  tipo_evento?: EventoListTipo | null; // Pode vir nulo
  detalhesPromotoras: EventoListPromotora[];
  detalhesFornecedores: EventoListFornecedor[];
};

export const getEventos = async (filters: EventoFilterState): Promise<EventoInterface[]> => {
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
  return response.data;
};

export const getOrcamentos = async (): Promise<EventoInterface[]> => {
  const response = await api.get('/orcamentos');
  return response.data;
};

export const getEventosList = async (): Promise<EventoListItem[]> => {
  const response = await api.get('/eventos/list');
  console.log('Eventos List Response:', response.data);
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
  console.log('Get Evento By ID Response:', response.data);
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

export const aprovarEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.put(`/eventos/${id}/aprovar`, {}); 
  return response.data;
};

export const finalizarEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.put(`/eventos/${id}/finalizar`, {}); 
  return response.data;
};

export const deleteEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/eventos/${id}`);
  return response.data;
};

export const downloadOrcamentoPdf = async (id: number): Promise<Blob> => {
  const response = await api.get(`/eventos/${id}/orcamento/pdf`, {
    responseType: 'blob' // Importante para receber arquivo binário
  });
  return response.data;
};

export const downloadRelatorioPdf = async (id: number): Promise<Blob> => {
  const response = await api.get(`/eventos/${id}/relatorio/pdf`, {
    responseType: 'blob' // Fundamental para o navegador entender que é um arquivo
  });
  return response.data;
};