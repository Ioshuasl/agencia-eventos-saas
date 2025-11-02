import api from "../api";

/**
 * Interface para representar uma única resposta a um campo de formulário.
 */
export interface RespostaIndividualInterface {
  campo_formulario_id: number;
  valor: string | number | string[] | null; // Pode ser texto, número ou um array para seleção múltipla
}

/**
 * Interface para o payload completo ao enviar as respostas de um formulário.
 * A promotora que está enviando é identificada pelo token de autenticação no backend.
 */
export interface RespostaFormularioPayload {
  formulario_id: number;
  evento_id: number;
  respostas: RespostaIndividualInterface[];
}

/**
 * Interface para representar um conjunto de respostas salvas,
 * conforme retornado pela API.
 */
export interface RespostaFormularioSalvaInterface {
  id: number;
  formulario_id: number;
  evento_id: number;
  promotora_id: number;
  data_envio: Date;
  respostas: Array<{
    campo_formulario_id: number;
    valor: string | number | string[] | null;
  }>;
}

/**
 * Envia as respostas de um formulário preenchido pela promotora.
 * Rota hipotética: POST /api/respostas-formulario
 * @param data O payload contendo os IDs do formulário/evento e o array de respostas.
 * @returns Uma Promise que resolve com o objeto da resposta salva.
 */
export const submitRespostasFormulario = async (
  data: RespostaFormularioPayload
): Promise<RespostaFormularioSalvaInterface> => {
  // A URL exata pode variar, mas '/respostas-formulario' é um padrão REST comum.
  const response = await api.post('/respostas-formulario', data);
  return response.data;
};

/**
 * Busca todas as respostas enviadas para um formulário específico em um determinado evento.
 * Rota hipotética: GET /api/eventos/:eventoId/formularios/:formularioId/respostas
 * @param eventoId O ID do evento.
 * @param formularioId O ID do formulário.
 * @returns Uma Promise que resolve com um array de respostas salvas.
 */
export const getRespostasByEventoAndFormulario = async (
  eventoId: number,
  formularioId: number
): Promise<RespostaFormularioSalvaInterface[]> => {
  const response = await api.get(
    `/eventos/${eventoId}/formularios/${formularioId}/respostas`
  );
  return response.data;
};
