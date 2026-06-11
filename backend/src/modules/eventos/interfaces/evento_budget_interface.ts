export interface CentroCustoAttributes {
  id: number;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateCentroCustoInput {
  nome: string;
  descricao?: string | null;
  ativo?: boolean;
}

export interface UpdateCentroCustoInput {
  nome?: string;
  descricao?: string | null;
  ativo?: boolean;
}

export interface ListCentrosCustoFilters {
  search?: string;
  ativo?: boolean;
}

export interface EventoBudgetItemAttributes {
  id: number;
  evento_id: number;
  centro_custo_id: number | null;
  descricao: string;
  valor_previsto: number;
  valor_realizado: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface EventoBudgetItemPublic extends EventoBudgetItemAttributes {
  centro_custo?: Pick<CentroCustoAttributes, 'id' | 'nome'> | null;
}

export interface CreateEventoBudgetItemInput {
  descricao: string;
  valor_previsto: number;
  valor_realizado?: number;
  centro_custo_id?: number | null;
}

export interface UpdateEventoBudgetItemInput {
  descricao?: string;
  valor_previsto?: number;
  valor_realizado?: number;
  centro_custo_id?: number | null;
}

export interface EventoBudgetPorCentroCusto {
  centro_custo_id: number | null;
  centro_custo_nome: string | null;
  valor_previsto: number;
  valor_realizado: number;
  variacao: number;
}

export interface EventoBudgetResumo {
  evento_id: number;
  valor_previsto: number;
  valor_realizado: number;
  variacao: number;
  itens: EventoBudgetItemPublic[];
  por_centro_custo: EventoBudgetPorCentroCusto[];
}
