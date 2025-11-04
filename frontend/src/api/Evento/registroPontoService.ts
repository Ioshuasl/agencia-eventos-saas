import api from "../api";
// Presumindo que estes tipos já existem em seus arquivos
import type { RegistroPontoInterface } from "@/types/Ponto/RegistroPontoInterface";
import type { TipoRegistroEnum } from "@/enum/TipoRegistroEnum";

// Interface atualizada para o payload (baseado no RegistroPontoSchema.ts)
export interface RegistrarPontoPayload {
  evento_id: number;
  tipo_registro: TipoRegistroEnum; // 'entrada' | 'saida'
  localizacao: string; // Coordenadas GPS
}

// ================== TIPO DE RESPOSTA CORRIGIDO ==================
/**
 * Define a estrutura da resposta da API ao registrar o ponto.
 *
 */
export interface RegistroPontoResponse {
  mensagem: string;
  registro_log: RegistroPontoInterface;
  status_diaria: any; // O ideal é tipar como DiaTrabalhoPromotoraInterface
}
// ==============================================================

/**
 * Cria um novo registro de ponto (entrada ou saída) para a promotora autenticada.
 * Rota: POST /api/registro-ponto/registrar
 *
 */
export const registrarPonto = async (
  data: RegistrarPontoPayload
): Promise<RegistroPontoResponse> => { // <-- TIPO DE RETORNO ATUALIZADO
  // Endpoint corrigido para /registro-ponto/registrar
  const response = await api.post('/registro-ponto/registrar', data);
  return response.data;
};


/**
 * Busca o histórico de pontos da promotora logada em um evento específico.
 * Rota: GET /api/registro-ponto/evento/:evento_id
 *
 */
export const getMeusRegistrosNoEvento = async (
  evento_id: number
): Promise<RegistroPontoInterface[]> => {
  // Endpoint corrigido e 'promotoraId' removido (backend usa o token)
  const response = await api.get(
    `/registro-ponto/evento/${evento_id}`
  );
  return response.data;
};