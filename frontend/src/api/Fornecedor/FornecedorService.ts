import api from '../api';
import { type FornecedorInterface } from '../../types/Fornecedor/FornecedorInterface';
import type { FornecedorFormData } from '@/schemas/FornecedorSchema';

/** Tipo simplificado para listas (dropdowns). */
export type FornecedorListItem = Pick<FornecedorInterface, 'id' | 'nome'>;

export interface FornecedorFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  cidade?: string;
  estado?: string;
  categoria_id?: string;
}

export interface FornecedorPaginatedResponse {
  data: FornecedorInterface[];
  meta: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    itemsPerPage: number;
  }
}

export const getFornecedores = async (filters?: FornecedorFilterParams): Promise<FornecedorPaginatedResponse> => {
  const response = await api.get<FornecedorPaginatedResponse>('/fornecedores', {
    params: filters
  });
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

export const autoCadastroFornecedor = async (data: FornecedorFormData): Promise<FornecedorInterface> => {
  const response = await api.post('/public/cadastro/fornecedor', data);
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

/**
 * Busca a lista simplificada de fornecedores (ID e Nome).
 * Rota: GET /api/fornecedores/list
 */
export const getFornecedoresList = async (): Promise<FornecedorListItem[]> => {
  const response = await api.get('/fornecedores/list');
  return response.data;
};