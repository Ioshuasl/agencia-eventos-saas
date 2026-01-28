// src/api/Whatsapp/grupoWhatsappService.ts

import api from '../api';
import { type GrupoWhatsappInterface } from '@/types/Whatsapp/GrupoWhatsappInterface';

export type { GrupoWhatsappInterface };

// Define o formato da resposta paginada que vem do backend
export interface GrupoResponse {
  data: GrupoWhatsappInterface[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateGrupoRemoteData {
  nome: string;
  description?: string;
  instancia_nome: string;
  participantes: string[];
  tipos_notificacao: string[];
}

export interface RemoteGroup {
  jid: string;
  subject: string;
  desc?: string;
}

const BASE_URL = '/grupos-whatsapp';

/**
 * Retorna a resposta completa (com paginação).
 * Para pegar os grupos, acesse .data no componente.
 */
export const getGrupos = async (): Promise<GrupoResponse> => {
  // Passamos limit alto para pegar todos por enquanto
  const response = await api.get(BASE_URL, { params: { limit: 1000 } });
  return response.data; 
};

export const createGrupoRemote = async (data: CreateGrupoRemoteData): Promise<GrupoWhatsappInterface> => {
  const response = await api.post(`${BASE_URL}/create-remote`, data);
  return response.data.grupo;
};

export const updateGrupo = async (id: number, data: Partial<GrupoWhatsappInterface>): Promise<GrupoWhatsappInterface> => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const deleteGrupo = async (id: number): Promise<void> => {
  await api.delete(`${BASE_URL}/${id}`);
};

/**
 * Busca grupos direto da API Evolution para exibir no modal.
 */
export const getRemoteGroups = async (instanceName: string): Promise<RemoteGroup[]> => {
  const response = await api.get(`${BASE_URL}/remote/${instanceName}`);
  return response.data;
};

/**
 * Envia a lista de grupos escolhidos para serem salvos no banco.
 */
export const importSelectedGroups = async (grupos: { jid: string; nome: string }[]): Promise<any> => {
  const response = await api.post(`${BASE_URL}/import`, { grupos });
  return response.data;
};