import type { DespesaStatus, DespesaTipo } from '../enum/index.js';

export interface DespesaAttributes {
  id: number;
  evento_id: number | null;
  tipo: DespesaTipo;
  descricao: string;
  valor: number;
  status: DespesaStatus;
  categoria_id: number | null;
  comprovante_url: string | null;
  membro_id: number | null;
  fornecedor_id: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface DespesaBeneficiarioResumo {
  id: number;
  nome: string;
}

export interface DespesaPublic extends DespesaAttributes {
  membro: DespesaBeneficiarioResumo | null;
  fornecedor: DespesaBeneficiarioResumo | null;
}

export interface CreateDespesaInput {
  evento_id?: number | null;
  tipo: DespesaTipo;
  descricao: string;
  valor: number;
  categoria_id?: number | null;
  comprovante_url?: string | null;
  membro_id?: number | null;
  fornecedor_id?: number | null;
}

export interface UpdateDespesaInput {
  descricao?: string;
  valor?: number;
  status?: DespesaStatus;
  categoria_id?: number | null;
  comprovante_url?: string | null;
}

export interface ListDespesasFilters {
  evento_id?: number;
  tipo?: DespesaTipo;
  status?: DespesaStatus;
  membro_id?: number;
  fornecedor_id?: number;
}
