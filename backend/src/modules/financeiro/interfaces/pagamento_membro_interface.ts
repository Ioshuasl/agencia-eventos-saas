export interface PagamentoMembroAttributes {
  id: number;
  membro_id: number;
  evento_id: number;
  valor_total: number;
  valor_pago: number;
  saldo: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface PagamentoMembroResumo {
  id: number;
  nome: string;
}

export interface PagamentoMembroPublic extends PagamentoMembroAttributes {
  membro: PagamentoMembroResumo | null;
}

export interface CreatePagamentoMembroInput {
  membro_id: number;
  evento_id: number;
  valor_total: number;
}

export interface UpdatePagamentoMembroInput {
  valor_total?: number;
}

export interface ListPagamentosMembrosFilters {
  evento_id?: number;
  membro_id?: number;
}

export interface GerarPagamentoMembroInput {
  membro_id: number;
  evento_id: number;
  valor_total: number;
}

export interface SaldoDevedorMembro {
  membro_id: number;
  evento_id: number | null;
  saldo_devedor: number;
}
