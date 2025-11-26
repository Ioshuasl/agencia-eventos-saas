import api from '../api';
import type { EscalaDoDiaItem } from '../../types/Dashboard/DashboardInterface';

/**
 * Payload para filtros do dashboard, caso queira expandir no futuro.
 * Por enquanto só usamos 'data'.
 */
export type DashboardFilter = {
  data: string; // Formato YYYY-MM-DD
};

/**
 * Busca a escala detalhada do dia (Promotoras, Eventos, Financeiro e Ponto).
 * Rota: GET /dashboard/escala-do-dia?data=YYYY-MM-DD
 */
export const getEscalaDoDia = async (data: string): Promise<EscalaDoDiaItem[]> => {
  const params = { data };
  
  // A rota no backend foi definida como /dashboard/escala-do-dia
  // Se o seu api.ts já tiver base URL, ele vai concatenar.
  const response = await api.get('/dashboard/escala-do-dia', { params });
  
  return response.data;
};