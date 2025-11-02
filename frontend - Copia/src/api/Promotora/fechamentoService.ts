import api from '../api';

/**
 * Interface para os dados enviados no corpo da requisição de fechamento.
 */
export interface FechamentoPayload { 
  data_vencimento: string; // Formato YYYY-MM-DD
}

/**
 * Interface para a resposta da API após a execução do fechamento.
 * (Ajuste as propriedades conforme o retorno real do seu controller)
 */
export interface FechamentoResponse {
  message: string;
  lancamentosGerados?: number; // Ex: Quantidade de lançamentos financeiros criados
  // Adicione outros campos que seu backend possa retornar
}

/**
 * Executa o processo de fechamento de pagamentos para todas as promotoras de um evento.
 * Corresponde à rota: POST /api/eventos/:id/fechamento-promotoras [cite: FechamentoRoutes.ts]
 * @param eventoId O ID do evento cujos pagamentos serão fechados.
 * @param data O payload contendo a data de vencimento dos pagamentos.
 * @returns Uma Promise que resolve com a resposta da API, como uma mensagem de sucesso.
 */
export const executarFechamentoPromotoras = async (
  eventoId: number,
  data: FechamentoPayload
): Promise<FechamentoResponse> => {
  const response = await api.post(`/eventos/${eventoId}/fechamento-promotoras`, data);
  return response.data;
};
