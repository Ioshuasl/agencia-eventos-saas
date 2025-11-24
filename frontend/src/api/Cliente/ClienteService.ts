import api from '../api';
import { type ClienteInterface } from '../../types/Cliente/ClienteInterface';

type ClienteCreationData = Omit<ClienteInterface, 'id' | 'endereco' | 'avaliacoes'>;

/** Tipo simplificado para listas (dropdowns). */
export type ClienteListItem = Pick<ClienteInterface, 'id' | 'nome_fantasia'>;

export const getClientes = async (): Promise<ClienteInterface[]> => {
  const response = await api.get('/clientes');
  console.log("retorno da função getClientes",response.data)
  return response.data;
};

export const getClienteById = async (id: number): Promise<ClienteInterface> => {
  const response = await api.get(`/clientes/${id}`);
  console.log("retorno da função getClienteById",response.data)
  return response.data;
};

export const createCliente = async (data: ClienteCreationData): Promise<ClienteInterface> => {
  const response = await api.post('/clientes', data);
  return response.data;
};

export const autoCadastroCliente = async (data: ClienteCreationData): Promise<ClienteInterface> => {
  const response = await api.post('/public/cadastro/cliente', data);
  return response.data;
};

export const updateCliente = async (id: number, data: Partial<ClienteCreationData>): Promise<ClienteInterface> => {
  const response = await api.put(`/clientes/${id}`, data);
  return response.data;
};

export const deleteCliente = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/clientes/${id}`);
  return response.data;
};

/**
 * Busca a lista simplificada de clientes (ID e Nome Fantasia).
 * Rota: GET /api/clientes/list
 */
export const getClientesList = async (): Promise<ClienteListItem[]> => {
  const response = await api.get('/clientes/list');
  return response.data;
};