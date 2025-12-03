import type { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import api from '../api';
import type { LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import type { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';

export type LancamentoCreationData = Omit<LancamentoFinanceiroInterface, 'id'>;
export type LancamentoUpdateData = Partial<LancamentoCreationData>;
export interface LancamentoFiltros {
  data_vencimento_inicio?: string; // Formato YYYY-MM-DD
  data_vencimento_fim?: string;    // Formato YYYY-MM-DD
  tipo?: LancamentoTipoEnum;
  status?: LancamentoStatusEnum;
  
  evento_id?: number;
  
}
export interface LancamentosResponse {
  lancamentos: LancamentoFinanceiroInterface[];
  somas: {
    total_receber_pendente: number;
    total_pagar_pendente: number;
  };
}

/**
 * Busca a lista de todos os lançamentos financeiros, com filtros opcionais.
 * Corresponde à rota: GET /api/lancamentos
 * @param filtros Um objeto opcional com os filtros a serem aplicados.
 * @returns Uma Promise que resolve com um array de lançamentos.
 */
export const getLancamentos = async (filtros?: LancamentoFiltros): Promise<LancamentosResponse> => {
  const response = await api.get('/lancamentos', { params: filtros });
  console.log(response.data)
  return response.data;
};

/**
 * Busca os dados de um lançamento específico pelo ID.
 * Corresponde à rota: GET /api/lancamentos/:id
 * @param id O ID do lançamento.
 * @returns Uma Promise que resolve com o objeto do lançamento.
 */
export const getLancamentoById = async (id: number): Promise<LancamentoFinanceiroInterface> => {
  const response = await api.get(`/lancamentos/${id}`);
  console.log(response.data)
  return response.data;
};

/**
 * Cria um novo lançamento financeiro.
 * Corresponde à rota: POST /api/lancamentos
 * @param data Os dados do novo lançamento.
 * @returns Uma Promise que resolve com o objeto do lançamento recém-criado.
 */
export const createLancamento = async (data: LancamentoCreationData): Promise<LancamentoFinanceiroInterface> => {
  const response = await api.post('/lancamentos', data);
  console.log(response.data)
  return response.data;
};

/**
 * Atualiza os dados de um lançamento existente.
 * Corresponde à rota: PUT /api/lancamentos/:id
 * @param id O ID do lançamento a ser atualizado.
 * @param data Os dados a serem modificados.
 * @returns Uma Promise que resolve com o objeto do lançamento atualizado.
 */
export const updateLancamento = async (id: number, data: LancamentoUpdateData): Promise<LancamentoFinanceiroInterface> => {
  const response = await api.put(`/lancamentos/${id}`, data);
  return response.data;
};

/**
 * Deleta um lançamento financeiro do sistema.
 * Corresponde à rota: DELETE /api/lancamentos/:id
 * @param id O ID do lançamento a ser deletado.
 * @returns Uma Promise que resolve quando a operação é concluída.
 */
export const deleteLancamento = async (id: number): Promise<void> => {
  await api.delete(`/lancamentos/${id}`);
};