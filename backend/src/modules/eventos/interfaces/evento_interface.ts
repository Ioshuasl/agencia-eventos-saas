import type { EventoDuracaoTipo, EventoStatus } from '../enum/index.js';

export interface EventoAttributes {
  id: number;
  orcamento_id: number;
  nome: string;
  descricao: string | null;
  data_inicio: Date;
  data_fim: Date;
  status: EventoStatus;
  duracao_tipo: EventoDuracaoTipo | null;
  centro_custo_id: number | null;
  valor_previsto: number;
  valor_realizado: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateEventoInput {
  orcamento_id: number;
  nome: string;
  descricao?: string | null;
  data_inicio: Date;
  data_fim: Date;
  duracao_tipo?: EventoDuracaoTipo | null;
  valor_previsto?: number;
  valor_realizado?: number;
}

export interface UpdateEventoInput {
  nome?: string;
  descricao?: string | null;
  data_inicio?: Date;
  data_fim?: Date;
  status?: EventoStatus;
  duracao_tipo?: EventoDuracaoTipo | null;
  valor_previsto?: number;
  valor_realizado?: number;
}

export type EventoPublic = EventoAttributes & {
  cliente_id: number;
};

export type EventoListItem = EventoPublic;

export interface ListEventosFilters {
  cliente_id?: number;
  orcamento_id?: number;
  status?: EventoStatus;
  search?: string;
}
