import api from "../api";
import type { RegistroPontoInterface, RegistroPontoCreationData } from "@/types/Ponto/RegistroPontoInterface";


/**
 * Cria um novo registro de ponto (entrada, saída, etc.) para a promotora autenticada.
 * Corresponde à rota: POST /api/registros-ponto [cite: RegistroPontoRoutes.ts]
 * @param data Os dados do novo registro de ponto.
 * @returns Uma Promise que resolve com o objeto do registro recém-criado.
 */
export const createRegistroPonto = async (
  data: RegistroPontoCreationData
): Promise<RegistroPontoInterface> => {
  const response = await api.post('/registros-ponto', data);
  return response.data;
};


/**
 * Busca todos os registros de ponto de uma promotora específica em um evento específico.
 * Corresponde à rota: GET /api/eventos/:eventoId/promotoras/:promotoraId/registros-ponto [cite: RegistroPontoRoutes.ts]
 * @param eventoId O ID do evento.
 * @param promotoraId O ID da promotora.
 * @returns Uma Promise que resolve com um array de registros de ponto.
 */
export const getRegistrosByEventoAndPromotora = async (
  eventoId: number,
  promotoraId: number
): Promise<RegistroPontoInterface[]> => {
  const response = await api.get(
    `/eventos/${eventoId}/promotoras/${promotoraId}/registros-ponto`
  );
  return response.data;
};
