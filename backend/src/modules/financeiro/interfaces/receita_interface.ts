import type { ReceitaStatus } from '../enum/index.js';
import type {
  CreateReceitaParcelaInput,
  ReceitaParcelaAttributes,
} from './receita_parcela_interface.js';

export interface ReceitaAttributes {
  id: number;
  evento_id: number;
  cliente_id: number;
  orcamento_id: number | null;
  valor_total: number;
  status: ReceitaStatus;
  created_at?: Date;
  updated_at?: Date;
}

export interface ReceitaPublic extends ReceitaAttributes {
  parcelas: ReceitaParcelaAttributes[];
}

export interface CreateReceitaInput {
  evento_id: number;
  cliente_id: number;
  orcamento_id?: number | null;
  valor_total: number;
  parcelas?: CreateReceitaParcelaInput[];
}

export interface UpdateReceitaInput {
  valor_total?: number;
  status?: ReceitaStatus;
}

export interface ListReceitasFilters {
  evento_id?: number;
  cliente_id?: number;
  status?: ReceitaStatus;
}
