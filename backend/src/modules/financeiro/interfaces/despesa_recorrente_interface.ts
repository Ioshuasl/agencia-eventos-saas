import type { DespesaRecorrentePeriodicidade } from '../enum/index.js';

export interface DespesaRecorrenteAttributes {
  id: number;
  descricao: string;
  valor: number;
  periodicidade: DespesaRecorrentePeriodicidade;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateDespesaRecorrenteInput {
  descricao: string;
  valor: number;
  periodicidade: DespesaRecorrentePeriodicidade;
}

export interface UpdateDespesaRecorrenteInput {
  descricao?: string;
  valor?: number;
  periodicidade?: DespesaRecorrentePeriodicidade;
}

export interface ListDespesasRecorrentesFilters {
  periodicidade?: DespesaRecorrentePeriodicidade;
  search?: string;
}
