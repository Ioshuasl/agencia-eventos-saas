import type { ReceitaParcelaStatus } from '../enum/index.js';

export interface ReceitaParcelaAttributes {
  id: number;
  receita_id: number;
  valor: number;
  vencimento: string;
  status: ReceitaParcelaStatus;
  categoria_id: number | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateReceitaParcelaInput {
  valor: number;
  vencimento: string;
  categoria_id?: number | null;
}

export interface UpdateReceitaParcelaInput {
  valor?: number;
  vencimento?: string;
  status?: ReceitaParcelaStatus;
  categoria_id?: number | null;
}
