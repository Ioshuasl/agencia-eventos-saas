//src/api/Sequencia/SequenciaService.ts

import api from '../api';
import { type SequenciaInterface } from '../../types/Sequencia/SequenciaInterface';

/**
 * Payload para a criação de uma nova sequência.
 */
export type SequenciaCreatePayload = SequenciaInterface;

/**
 * Payload para a atualização de uma sequência (só permite mudar o valor).
 */
export type SequenciaUpdatePayload = Pick<SequenciaInterface, 'proximo_valor'>;

/**
 * Busca a lista de todas as sequências de configuração.
 * Rota: GET /api/sequencias
 */
export const getSequencias = async (): Promise<SequenciaInterface[]> => {
  const response = await api.get('/sequencias');
  return response.data;
};

/**
 * Busca uma sequência específica pelo seu nome (PK).
 * Rota: GET /api/sequencias/:nome
 */
export const getSequenciaByNome = async (nome: string): Promise<SequenciaInterface> => {
  const response = await api.get(`/sequencias/${nome}`);
  return response.data;
};

/**
 * Cria uma nova configuração de sequência.
 * Rota: POST /api/sequencias
 */
export const createSequencia = async (data: SequenciaCreatePayload): Promise<SequenciaInterface> => {
  const response = await api.post('/sequencias', data);
  return response.data;
};

/**
 * Atualiza o 'proximo_valor' de uma sequência existente.
 * Rota: PUT /api/sequencias/:nome
 */
export const updateSequencia = async (nome: string, data: SequenciaUpdatePayload): Promise<SequenciaInterface> => {
  const response = await api.put(`/sequencias/${nome}`, data);
  return response.data;
};

/**
 * Deleta uma configuração de sequência.
 * Rota: DELETE /api/sequencias/:nome
 */
export const deleteSequencia = async (nome: string): Promise<{ message: string }> => {
  const response = await api.delete(`/sequencias/${nome}`);
  return response.data;
};