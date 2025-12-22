import api from '../api';
import type { UniformeInterface, UniformeCreationPayload } from '../../types/Evento/UniformeInterface';

export type PaginationInfo = {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
};

export type GetUniformesResponse = {
  data: UniformeInterface[];
  meta: PaginationInfo;
};

export const getUniformes = async (params?: any): Promise<GetUniformesResponse> => {
  // Envia os filtros/paginação como query strings
  const response = await api.get('/uniformes', { params });
  return response.data;
};

export const getUniformeById = async (id: number): Promise<UniformeInterface> => {
  const response = await api.get(`/uniformes/${id}`);
  return response.data;
};

export const createUniforme = async (data: UniformeCreationPayload): Promise<UniformeInterface> => {
  const response = await api.post('/uniformes', data);
  return response.data;
};

export const updateUniforme = async (id: number, data: Partial<UniformeCreationPayload>): Promise<UniformeInterface> => {
  const response = await api.put(`/uniformes/${id}`, data);
  return response.data;
};

export const deleteUniforme = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/uniformes/${id}`);
  return response.data;
};

export const uploadFotoUniforme = async (id: number, file: File): Promise<UniformeInterface> => {
  const formData = new FormData();
  formData.append('foto', file);
  const response = await api.put(`/uniformes/${id}/foto`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};