import api from '../api';
import type { ExperienciaInterface } from '../../types/Experiencia/ExperienciaInterface';

// Tipo para os dados de criação (apenas a descrição)
export type ExperienciaCreationData = Omit<ExperienciaInterface, 'id'>;

// Tipo para os dados de atualização (descrição opcional)
export type ExperienciaUpdateData = Partial<ExperienciaCreationData>;

/**
 * Busca a lista de todas as experiências cadastradas no sistema.
 * Requer autenticação e permissão 'experiencia:listar'.
 * @returns Uma Promise que resolve com um array de experiências.
 */
export const getExperiencias = async (): Promise<ExperienciaInterface[]> => {
  const response = await api.get('/experiencias');
  return response.data;
};

/**
 * Busca os dados de uma experiência específica pelo ID.
 * Requer autenticação e permissão 'experiencia:visualizar' (ou similar).
 * @param id O ID da experiência.
 * @returns Uma Promise que resolve com o objeto da experiência (ou null se não encontrada).
 */
export const getExperienciaById = async (id: number): Promise<ExperienciaInterface> => {
  const response = await api.get(`/experiencias/${id}`);
  return response.data;
};

/**
 * Cria uma nova experiência no sistema.
 * Requer autenticação e permissão 'experiencia:criar'.
 * @param data Os dados da nova experiência (apenas a descrição).
 * @returns Uma Promise que resolve com o objeto da experiência recém-criada.
 */
export const createExperiencia = async (data: ExperienciaCreationData): Promise<ExperienciaInterface> => {
  const response = await api.post('/experiencias', data);
  return response.data;
};

/**
 * Atualiza os dados de uma experiência existente.
 * Requer autenticação e permissão 'experiencia:editar'.
 * @param id O ID da experiência a ser atualizada.
 * @param data Os dados a serem modificados (descrição opcional).
 * @returns Uma Promise que resolve com o objeto da experiência atualizada.
 */
export const updateExperiencia = async (id: number, data: ExperienciaUpdateData): Promise<ExperienciaInterface> => {
  const response = await api.put(`/experiencias/${id}`, data);
  return response.data;
};

/**
 * Deleta uma experiência do sistema.
 * Requer autenticação e permissão 'experiencia:deletar'.
 * @param id O ID da experiência a ser deletada.
 * @returns Uma Promise que resolve com uma mensagem de sucesso ou void (dependendo da API).
 */
export const deleteExperiencia = async (id: number): Promise<void> => {
  // A rota DELETE retorna 204 No Content, então não há 'data' na resposta.
  await api.delete(`/experiencias/${id}`);
};