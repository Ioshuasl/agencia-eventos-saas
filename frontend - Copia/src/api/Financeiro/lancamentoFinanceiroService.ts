import api from '../api';
import type { LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';

/**
 * Tipo para os dados de criação de um novo lançamento.
 * Omitimos 'id', pois é gerado pelo backend.
 */
export type LancamentoCreationData = Omit<LancamentoFinanceiroInterface, 'id'>;

/**
 * Tipo para os dados de atualização de um lançamento.
 * Todos os campos são opcionais.
 */
export type LancamentoUpdateData = Partial<LancamentoCreationData>;

/**
 * Interface para os filtros opcionais ao buscar a lista de lançamentos.
 * Os nomes das propriedades devem corresponder às chaves esperadas em `req.query` no backend.
 */
export interface LancamentoFiltros {
  dataInicio?: string; // Formato YYYY-MM-DD
  dataFim?: string;    // Formato YYYY-MM-DD
  tipo?: 'receita' | 'despesa';
  evento_id?: number;
  // Adicione outros filtros que seu backend suportar
}

/**
 * Busca a lista de todos os lançamentos financeiros, com filtros opcionais.
 * Corresponde à rota: GET /api/lancamentos [cite: LancamentoFinanceiroRoutes.ts]
 * @param filtros Um objeto opcional com os filtros a serem aplicados.
 * @returns Uma Promise que resolve com um array de lançamentos.
 */
export const getLancamentos = async (filtros?: LancamentoFiltros): Promise<LancamentoFinanceiroInterface[]> => {
  // O Axios transforma o objeto 'params' em query parameters na URL.
  // Ex: /api/lancamentos?tipo=receita&dataInicio=2023-01-01
  const response = await api.get('/lancamentos', { params: filtros });
  return response.data;
};

/**
 * Busca os dados de um lançamento específico pelo ID.
 * Corresponde à rota: GET /api/lancamentos/:id [cite: LancamentoFinanceiroRoutes.ts]
 * @param id O ID do lançamento.
 * @returns Uma Promise que resolve com o objeto do lançamento.
 */
export const getLancamentoById = async (id: number): Promise<LancamentoFinanceiroInterface> => {
  const response = await api.get(`/lancamentos/${id}`);
  return response.data;
};

/**
 * Cria um novo lançamento financeiro.
 * Corresponde à rota: POST /api/lancamentos [cite: LancamentoFinanceiroRoutes.ts]
 * @param data Os dados do novo lançamento.
 * @returns Uma Promise que resolve com o objeto do lançamento recém-criado.
 */
export const createLancamento = async (data: LancamentoCreationData): Promise<LancamentoFinanceiroInterface> => {
  const response = await api.post('/lancamentos', data);
  return response.data;
};

/**
 * Atualiza os dados de um lançamento existente.
 * Corresponde à rota: PUT /api/lancamentos/:id [cite: LancamentoFinanceiroRoutes.ts]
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
 * Corresponde à rota: DELETE /api/lancamentos/:id [cite: LancamentoFinanceiroRoutes.ts]
 * @param id O ID do lançamento a ser deletado.
 * @returns Uma Promise que resolve quando a operação é concluída.
 */
export const deleteLancamento = async (id: number): Promise<void> => {
  await api.delete(`/lancamentos/${id}`);
};
