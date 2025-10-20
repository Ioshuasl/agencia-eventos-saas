import api from '../api';
import { type FornecedorInterface } from '../../types/Fornecedor/FornecedorInterface';
import type { FornecedorFormData } from '@/schemas/FornecedorSchema';

export const getFornecedores = async (): Promise<FornecedorInterface[]> => {
  const response = await api.get('/fornecedores');
  console.log("fornecedores",response.data)
  return response.data;
};

export const getFornecedorById = async (id: number): Promise<FornecedorInterface> => {
  const response = await api.get(`/fornecedores/${id}`);
  return response.data;
};

export const createFornecedor = async (data: FornecedorFormData): Promise<FornecedorInterface> => {
  const response = await api.post('/fornecedores', data);
  return response.data;
};

export const updateFornecedor = async (id: number, data: Partial<FornecedorFormData>): Promise<FornecedorInterface> => {
  const response = await api.put(`/fornecedores/${id}`, data);
  return response.data;
};

export const deleteFornecedor = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/fornecedores/${id}`);
  return response.data;
};