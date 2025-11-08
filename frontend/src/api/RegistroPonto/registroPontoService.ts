import api from "../api";
import type { RegistroPontoInterface } from "@/types/Ponto/RegistroPontoInterface";
import type { DiaTrabalhoPromotoraInterface } from "@/types/Evento/EventoPromotoraInterface";
import type { TipoRegistroEnum } from "@/enum/TipoRegistroEnum";

// Interface para o payload [REFATORADO]
export interface RegistrarPontoPayload {
  evento_id: number; // <-- CORRIGIDO: O backend espera o evento_id
  tipo_registro: TipoRegistroEnum;
  localizacao: string; // Coordenadas GPS
}

// Interface para a Resposta [MANTIDO]
export interface RegistroPontoResponse {
  mensagem: string;
  registro_log: RegistroPontoInterface;
  status_diaria: DiaTrabalhoPromotoraInterface; // O backend retorna a diária atualizada
}

/**
 * Cria um novo registro de ponto (entrada, saída ou intervalo).
 * Rota: POST /api/registro-ponto/registrar
 * [REFATORADO]
 */
export const registrarPonto = async (
  data: RegistrarPontoPayload // <-- CORRIGIDO: Recebe o payload completo
): Promise<RegistroPontoResponse> => {
  const response = await api.post(`/registro-ponto/registrar`, data);
  console.log('resposta do endpoint de registrar ponto',response.data.message)
  return response.data;
};

/**
 * Busca o histórico de pontos da promotora logada em um evento específico.
 * Rota: GET /api/registro-ponto/evento/:evento_id
 * [MANTIDO]
 */
export const getMeusRegistrosNoEvento = async (
  evento_id: number
): Promise<RegistroPontoInterface[]> => {
  const response = await api.get(
    `/registro-ponto/evento/${evento_id}`
  );
  return response.data;
};