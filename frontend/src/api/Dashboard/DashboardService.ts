// api/Dashboard/DashboardService.ts
import api from '../api';
import type { EscalaDoDiaItem, LancamentoFuturoItem } from '../../types/Dashboard/DashboardInterface';

/**
 * Busca a escala detalhada do dia.
 */
export const getEscalaDoDia = async (data: string): Promise<EscalaDoDiaItem[]> => {
  const params = { data };
  const response = await api.get('/dashboard/escala-do-dia', { params });
  console.log(response.data)
  return response.data;
};

/**
 * Busca os lançamentos financeiros a vencer a partir da data informada.
 */
export const getFinanceiroFuturo = async (data: string): Promise<LancamentoFuturoItem[]> => {
  const params = { data };
  const response = await api.get('/dashboard/financeiro-futuro', { params });
  return response.data;
};

export const getFinanceiroDia = async (data: string): Promise<LancamentoFuturoItem[]> => {
  const params = { data };
  const response = await api.get('/dashboard/financeiro-dia', { params });
  return response.data;
};