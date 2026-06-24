import type { PontoStatusValidacao } from '../enum/ponto_status_validacao_enum.js';
import type { PontoTipo } from '../enum/ponto_tipo_enum.js';

export interface PontoAttributes {
  id: number;
  diaria_id: number;
  tipo: PontoTipo;
  data_hora: Date;
  foto_url: string | null;
  status_validacao: PontoStatusValidacao;
  form_version_id: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreatePontoInput {
  diaria_id: number;
  tipo: PontoTipo;
  data_hora: Date;
  foto_url: string | null;
  status_validacao?: PontoStatusValidacao;
  form_version_id?: number | null;
}

export interface ListPontosFilters {
  diaria_id?: number;
}
