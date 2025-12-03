import api from '../api';
import { type CategoriaFinanceiraInterface } from '@/types/Financeiro/CategoriaFinanceiraInterface';

export type CreateCategoriaPayload = Omit<CategoriaFinanceiraInterface, 'id' | 'created_at' | 'updated_at'>;

export const getCategoriasFinanceiras = async (ativa?: boolean): Promise<CategoriaFinanceiraInterface[]> => {
  const params = ativa !== undefined ? { ativa } : {};
  const response = await api.get('/categorias-financeiras', { params });
  console.log(response.data)
  return response.data;
};

export const getCategoriaById = async (id: number): Promise<CategoriaFinanceiraInterface> => {
  const response = await api.get(`/categorias-financeiras/${id}`);
  return response.data;
};

export const createCategoriaFinanceira = async (data: CreateCategoriaPayload): Promise<CategoriaFinanceiraInterface> => {
  const response = await api.post('/categorias-financeiras', data);
  console.log(response.data)
  return response.data;
};

export const updateCategoriaFinanceira = async (id: number, data: Partial<CreateCategoriaPayload>): Promise<CategoriaFinanceiraInterface> => {
  const response = await api.put(`/categorias-financeiras/${id}`, data);
  return response.data;
};

export const deleteCategoriaFinanceira = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/categorias-financeiras/${id}`);
  return response.data;
};