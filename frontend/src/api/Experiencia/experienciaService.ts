import api from '../api';
import type { ExperienciaInterface } from '../../types/Experiencia/ExperienciaInterface';

// Tipo para os dados de criação (apenas a descrição)
export type ExperienciaCreationData = Omit<ExperienciaInterface, 'id'>;

// Tipo para os dados de atualização (descrição opcional)
export type ExperienciaUpdateData = Partial<ExperienciaCreationData>;

export const getExperiencias = async (): Promise<ExperienciaInterface[]> => {
  const response = await api.get('/experiencias');
  return response.data;
};

export const getExperienciaById = async (id: number): Promise<ExperienciaInterface> => {
  const response = await api.get(`/experiencias/${id}`);
  return response.data;
};

export const createExperiencia = async (data: ExperienciaCreationData): Promise<ExperienciaInterface> => {
  const response = await api.post('/experiencias', data);
  return response.data;
};

export const updateExperiencia = async (id: number, data: ExperienciaUpdateData): Promise<ExperienciaInterface> => {
  const response = await api.put(`/experiencias/${id}`, data);
  return response.data;
};

export const deleteExperiencia = async (id: number): Promise<void> => {
  await api.delete(`/experiencias/${id}`);
};