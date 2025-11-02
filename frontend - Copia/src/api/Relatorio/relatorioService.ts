import api from '../api';
import type { RelatorioAnaliseClientesInterface, RelatorioAtividadesInterface, RelatorioFinanceiroEventoInterface, RelatorioFluxoCaixaInterface, RelatorioRentabilidadeInterface } from '@/types/Relatorio/RelatorioInterface';

/**
 * Parâmetros para o relatório de fluxo de caixa.
 */
export interface FluxoCaixaFiltros {
  dataInicio: string; // Formato YYYY-MM-DD
  dataFim: string;    // Formato YYYY-MM-DD
}


// --- Funções do Serviço ---

/**
 * Gera o relatório de atividades das promotoras para um evento específico.
 * Corresponde à rota: GET /api/eventos/:id/relatorio-atividades [cite: RelatorioRoutes.ts]
 * @param eventoId O ID do evento.
 * @returns Uma Promise que resolve com os dados do relatório de atividades.
 */
export const gerarRelatorioAtividades = async (eventoId: number): Promise<RelatorioAtividadesInterface[]> => {
  const response = await api.get(`/eventos/${eventoId}/relatorio-atividades`);
  return response.data;
};

/**
 * Gera o relatório financeiro consolidado para um evento específico.
 * Corresponde à rota: GET /api/eventos/:id/relatorio-financeiro [cite: RelatorioRoutes.ts]
 * @param eventoId O ID do evento.
 * @returns Uma Promise que resolve com os dados do relatório financeiro.
 */
export const gerarRelatorioFinanceiroEvento = async (eventoId: number): Promise<RelatorioFinanceiroEventoInterface> => {
  const response = await api.get(`/eventos/${eventoId}/relatorio-financeiro`);
  return response.data;
};

/**
 * Gera o relatório de análise de clientes.
 * Corresponde à rota: GET /api/relatorios/analise-clientes [cite: RelatorioRoutes.ts]
 * @returns Uma Promise que resolve com os dados da análise de clientes.
 */
export const gerarRelatorioAnaliseClientes = async (): Promise<RelatorioAnaliseClientesInterface[]> => {
  const response = await api.get('/relatorios/analise-clientes');
  return response.data;
};

/**
 * Gera o relatório de rentabilidade por tipo de evento.
 * Corresponde à rota: GET /api/relatorios/rentabilidade-por-tipo [cite: RelatorioRoutes.ts]
 * @returns Uma Promise que resolve com os dados do relatório de rentabilidade.
 */
export const gerarRelatorioRentabilidadePorTipo = async (): Promise<RelatorioRentabilidadeInterface[]> => {
  const response = await api.get('/relatorios/rentabilidade-por-tipo');
  return response.data;
};

/**
 * Gera o relatório de fluxo de caixa para um período específico.
 * Corresponde à rota: GET /api/relatorios/fluxo-de-caixa [cite: RelatorioRoutes.ts]
 * @param filtros Um objeto contendo data de início e fim.
 * @returns Uma Promise que resolve com os dados do fluxo de caixa.
 */
export const gerarRelatorioFluxoDeCaixa = async (filtros: FluxoCaixaFiltros): Promise<RelatorioFluxoCaixaInterface[]> => {
  const response = await api.get('/relatorios/fluxo-de-caixa', { params: filtros });
  return response.data;
};
