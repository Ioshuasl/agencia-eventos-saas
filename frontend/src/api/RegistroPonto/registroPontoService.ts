import api from "../api";
import type { RegistroPontoInterface } from "@/types/Ponto/RegistroPontoInterface";
import type { DiaTrabalhoPromotoraInterface } from "@/types/Evento/EventoPromotoraInterface";
import type { TipoRegistroEnum } from "@/enum/TipoRegistroEnum";

// Interface para o payload
export interface RegistrarPontoPayload {
  evento_id: number;
  tipo_registro: TipoRegistroEnum;
  localizacao: string; // "lat, long"
  foto?: File; // <--- Arquivo opcional
}

export interface RegistroPontoResponse {
  mensagem: string;
  registro_log: RegistroPontoInterface;
  status_diaria: DiaTrabalhoPromotoraInterface;
}

/**
 * Cria um novo registro de ponto.
 * Usa FormData para permitir upload de foto.
 */
export const registrarPonto = async (
  data: RegistrarPontoPayload
): Promise<RegistroPontoResponse> => {

  const formData = new FormData();

  // Anexa campos de texto
  formData.append('evento_id', String(data.evento_id));
  formData.append('tipo_registro', data.tipo_registro);
  formData.append('localizacao', data.localizacao);

  // Anexa arquivo se existir
  if (data.foto) {
    formData.append('foto', data.foto);
  }

  // O axios detecta FormData e ajusta o Content-Type automaticamente para multipart/form-data
  const response = await api.post<RegistroPontoResponse>('/registro-ponto/registrar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const getMeusRegistrosNoEvento = async (
  evento_id: number
): Promise<RegistroPontoInterface[]> => {
  const response = await api.get(
    `/registro-ponto/evento/${evento_id}`
  );
  return response.data;
};