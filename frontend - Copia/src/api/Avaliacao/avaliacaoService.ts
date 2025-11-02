import api from '../api';
import type { AvaliacaoInterface } from '@/types/Avaliacao/AvaliacaoInterface';

/**
 * Tipo para os dados de criação de uma nova avaliação.
 * Omitimos 'id' e 'data_avaliacao' que são gerados pelo backend.
 */
export type AvaliacaoCreationData = Omit<AvaliacaoInterface, 'id' | 'data_avaliacao'>;

/**
 * Cria uma nova avaliação para uma promotora em um evento.
 * Corresponde à rota: POST /api/avaliacoes [cite: AvaliacaoRoutes.ts]
 * @param data Os dados da nova avaliação (nota, comentário, IDs, etc.).
 * @returns Uma Promise que resolve com o objeto da avaliação recém-criada.
 */
export const createAvaliacao = async (data: AvaliacaoCreationData): Promise<AvaliacaoInterface> => {
  const response = await api.post('/avaliacoes', data);
  return response.data;
};
