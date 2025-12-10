import api from '../api';
import type { PerfilPromotoraInterface } from '@/types/Promotora/PerfilPromotoraInterface';

/**
 * Interface simples para os dados enviados no cadastro/edição
 * (O ID não é enviado no corpo, apenas o nome)
 */
export interface PerfilPromotoraFormData {
  nome: string;
}

/**
 * [R] Listar todos os perfis
 * Rota Backend: GET /promotoras/perfis (ou /perfis-promotora, conforme sua correção)
 */
export const getPerfisPromotora = async (): Promise<PerfilPromotoraInterface[]> => {
  // OBS: Se você alterou a rota no backend para '/perfis-promotora' para corrigir o conflito,
  // mantenha essa URL. Se corrigiu a ordem no index.ts, pode usar '/promotoras/perfis'.
  const response = await api.get('/promotoras/perfis');
  return response.data;
};

/**
 * [R] Buscar um perfil específico pelo ID
 * Rota Backend: GET /promotoras/perfis/:id
 */
export const getPerfilPromotoraById = async (id: number): Promise<PerfilPromotoraInterface> => {
  const response = await api.get(`/promotoras/perfis/${id}`);
  return response.data;
};

/**
 * [C] Criar um novo perfil
 * Rota Backend: POST /promotoras/perfis
 */
export const createPerfilPromotora = async (data: PerfilPromotoraFormData): Promise<PerfilPromotoraInterface> => {
  const response = await api.post('/promotoras/perfis', data);
  return response.data;
};

/**
 * [U] Atualizar um perfil existente
 * Rota Backend: PUT /promotoras/perfis/:id
 */
export const updatePerfilPromotora = async (id: number, data: PerfilPromotoraFormData): Promise<PerfilPromotoraInterface> => {
  const response = await api.put(`/promotoras/perfis/${id}`, data);
  return response.data;
};

/**
 * [D] Deletar um perfil
 * Rota Backend: DELETE /promotoras/perfis/:id
 */
export const deletePerfilPromotora = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/promotoras/perfis/${id}`);
  return response.data;
};