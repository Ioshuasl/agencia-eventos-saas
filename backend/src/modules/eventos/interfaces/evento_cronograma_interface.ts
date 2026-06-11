import type { EventoCronogramaEtapaStatus } from '../enum/index.js';

export interface EventoCronogramaEtapaAttributes {
  id: number;
  evento_id: number;
  titulo: string;
  descricao: string | null;
  data_prevista: Date;
  ordem: number;
  responsavel_user_id: number | null;
  status: EventoCronogramaEtapaStatus;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateEventoCronogramaEtapaInput {
  titulo: string;
  descricao?: string | null;
  data_prevista: Date;
  ordem?: number;
  responsavel_user_id?: number | null;
  status?: EventoCronogramaEtapaStatus;
}

export interface UpdateEventoCronogramaEtapaInput {
  titulo?: string;
  descricao?: string | null;
  data_prevista?: Date;
  ordem?: number;
  responsavel_user_id?: number | null;
  status?: EventoCronogramaEtapaStatus;
}
