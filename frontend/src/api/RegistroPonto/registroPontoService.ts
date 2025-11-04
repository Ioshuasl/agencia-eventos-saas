// src/api/RegistroPonto/registroPontoService.ts

import api from "../api";
import type { RegistroPontoInterface } from "@/types/Ponto/RegistroPontoInterface";
// (Presumindo que DiaTrabalhoPromotoraInterface exista)
import type { DiaTrabalhoPromotoraInterface } from "@/types/Evento/EventoPromotoraInterface";
import type { TipoRegistroEnum } from "@/enum/TipoRegistroEnum";

// Interface para o payload [REFATORADO]
export interface RegistrarPontoPayload {
  tipo_registro: TipoRegistroEnum; // 'entrada' | 'saida'
  localizacao: string; // Coordenadas GPS
}

// Interface para a Resposta [MANTIDO]
export interface RegistroPontoResponse {
  mensagem: string;
  registro_log: RegistroPontoInterface;
  status_diaria: DiaTrabalhoPromotoraInterface; // O backend retorna a diária atualizada
}

/**
 * Cria um novo registro de ponto (entrada ou saída) para UMA DIÁRIA.
 * Rota: POST /api/registro-ponto/diaria/:dia_trabalho_id
 * [REFATORADO]
 */
export const registrarPonto = async (
  dia_trabalho_id: number, // <-- ID da diária
  data: RegistrarPontoPayload  // <-- Payload do body
): Promise<RegistroPontoResponse> => {
  // Endpoint corrigido
  const response = await api.post(`/registro-ponto/diaria/${dia_trabalho_id}`, data);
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