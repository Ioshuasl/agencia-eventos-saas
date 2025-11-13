// Localização: src/api/TipoEvento/tipoEventoService.ts

import api from '../api'; //

/**
 * Interface para os dados de um Tipo de Evento, conforme o backend.
 * (Esta é a interface que o backend retorna)
 */
export interface TipoEventoData {
  id: number;
  nome: string;
  ativo: boolean;
}

/**
 * Payload para a CRIAÇÃO de um novo Tipo de Evento.
 * (Baseado no TipoEventoSchema.ts do backend)
 */
export type TipoEventoCreatePayload = {
  nome: string;
  ativo?: boolean;
};

/**
 * Payload para a ATUALIZAÇÃO de um Tipo de Evento.
 * (Baseado no TipoEventoSchema.ts do backend)
 */
export type TipoEventoUpdatePayload = Partial<TipoEventoCreatePayload>;


// --- Funções da API ---

/**
 * Busca a lista de Tipos de Evento (geralmente para comboboxes).
 * Rota: GET /api/tipos-evento
 */
export const getTiposEvento = async (incluirInativos: boolean = false): Promise<TipoEventoData[]> => {
  const response = await api.get('/tipos-evento', {
    params: { incluirInativos }
  });
  return response.data;
};

/**
 * Busca um único Tipo de Evento pelo ID.
 * Rota: GET /api/tipos-evento/:id
 */
export const getTipoEventoById = async (id: number): Promise<TipoEventoData> => {
  const response = await api.get(`/tipos-evento/${id}`);
  return response.data;
};

/**
 * Cria um novo Tipo de Evento.
 * Rota: POST /api/tipos-evento
 */
export const createTipoEvento = async (data: TipoEventoCreatePayload): Promise<TipoEventoData> => {
  const response = await api.post('/tipos-evento', data);
  return response.data;
};

/**
 * Atualiza um Tipo de Evento existente.
 * Rota: PUT /api/tipos-evento/:id
 */
export const updateTipoEvento = async (id: number, data: TipoEventoUpdatePayload): Promise<TipoEventoData> => {
  const response = await api.put(`/tipos-evento/${id}`, data);
  return response.data;
};

/**
 * Deleta (desativa) um Tipo de Evento.
 * Rota: DELETE /api/tipos-evento/:id
 */
export const deleteTipoEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/tipos-evento/${id}`);
  return response.data;
};

/**
 * Deleta (permanentemente) um Tipo de Evento.
 * Rota: DELETE /api/tipos-evento/:id/permanent
 */
export const permanentDeleteTipoEvento = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/tipos-evento/${id}/permanent`);
  return response.data;
};