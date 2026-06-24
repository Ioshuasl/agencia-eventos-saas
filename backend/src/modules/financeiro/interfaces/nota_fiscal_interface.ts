import type { NotaFiscalStatus, NotaFiscalTipo } from '../enum/index.js';



export interface NotaFiscalAttributes {

  id: number;

  evento_id: number | null;

  tipo: NotaFiscalTipo;

  numero: string;

  serie: string | null;

  valor: number;

  emitida_em: Date;

  status: NotaFiscalStatus;

  arquivo_url: string | null;

  created_at?: Date;

  updated_at?: Date;

}



export interface CreateNotaFiscalInput {

  evento_id?: number | null;

  tipo: NotaFiscalTipo;

  numero: string;

  serie?: string | null;

  valor: number;

  emitida_em: Date;

  status?: NotaFiscalStatus;

  arquivo_url?: string | null;

}



export interface UpdateNotaFiscalInput {

  evento_id?: number | null;

  tipo?: NotaFiscalTipo;

  numero?: string;

  serie?: string | null;

  valor?: number;

  emitida_em?: Date;

  status?: NotaFiscalStatus;

  arquivo_url?: string | null;

}



export interface ListNotasFiscaisFilters {

  evento_id?: number;

  tipo?: NotaFiscalTipo;

  status?: NotaFiscalStatus;

}

