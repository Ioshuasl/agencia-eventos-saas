import api from '../api';
import { type ClienteInterface } from '../../types/Cliente/ClienteInterface';

type ClienteCreationData = Omit<ClienteInterface, 'id' | 'endereco' | 'avaliacoes'>;

export const getClientes = async (): Promise<ClienteInterface[]> => {
  const response = await api.get('/clientes');
  return response.data;
};

export const getClienteById = async (id: number): Promise<ClienteInterface> => {
  const response = await api.get(`/clientes/${id}`);
  return response.data;
};

export const createCliente = async (data: ClienteCreationData): Promise<ClienteInterface> => {
  const response = await api.post('/clientes', data);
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