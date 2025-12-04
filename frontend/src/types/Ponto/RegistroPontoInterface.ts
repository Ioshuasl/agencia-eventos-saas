import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';

export interface RegistroPontoInterface {
  id: number;
  promotora_id: number;
  evento_id: number;
  hora_registro: string;
  tipo_registro: TipoRegistroEnum;
  localizacao: string | null;
  foto_url: string | null; // <--- Novo campo vindo da API
  data_criacao: string;
}

// Omitimos campos gerados pelo backend
export type RegistroPontoCreationData = {
  evento_id: number;
  tipo_registro: TipoRegistroEnum;
  localizacao: string;
  foto?: File; // <--- Novo campo para envio do arquivo
};