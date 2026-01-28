//src/api/Whatsapp/instanciaWhatsappService.ts

import api from '../api'; // Ajuste o caminho conforme sua estrutura
import { type InstanciaWhatsappFormData } from '../../schemas/InstanciaWhatsappSchema'; 
import type { InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';

/**
 * Busca a lista de todas as instâncias de WhatsApp cadastradas.
 * @returns Uma Promise que resolve com um array de instâncias.
 */
export const getInstancias = async (): Promise<InstanciaWhatsappInterface[]> => {
  const response = await api.get('/instancias');
  return response.data;
};

/**
 * Busca o status de conexão em tempo real da Evolution API.
 * @param instanceName Nome da instância na Evolution
 */
export const getConnectionStatus = async (instanceName: string): Promise<{ instance: { state: string } }> => {
  // Rota definida no passo anterior (backend)
  const response = await api.get(`/status/${instanceName}`);
  return response.data;
};

/**
 * Busca os dados de uma instância específica pelo ID.
 * @param id O ID da instância.
 * @returns Uma Promise que resolve com o objeto da instância.
 */
export const getInstanciaById = async (id: number): Promise<InstanciaWhatsappInterface> => {
  const response = await api.get(`/instancias/${id}`);
  return response.data;
};

/**
 * Cria uma nova instância de WhatsApp.
 * @param data Os dados do formulário validado pelo Zod.
 * @returns Uma Promise que resolve com o objeto criado.
 */
export const createInstancia = async (data: InstanciaWhatsappFormData): Promise<InstanciaWhatsappInterface> => {
  const response = await api.post('/instancias', data);
  return response.data;
};

/**
 * Atualiza os dados de uma instância existente.
 * @param id O ID da instância a ser atualizada.
 * @param data Os dados a serem modificados (Partial permite enviar apenas o que mudou).
 * @returns Uma Promise que resolve com o objeto atualizado.
 */
export const updateInstancia = async (id: number, data: Partial<InstanciaWhatsappFormData>): Promise<InstanciaWhatsappInterface> => {
  const response = await api.put(`/instancias/${id}`, data);
  return response.data;
};

/**
 * Deleta uma instância do sistema.
 * @param id O ID da instância a ser deletada.
 * @returns Uma Promise que resolve com uma mensagem de sucesso.
 */
export const deleteInstancia = async (id: number): Promise<{ message: string }> => {
  const response = await api.delete(`/instancias/${id}`);
  return response.data;
};