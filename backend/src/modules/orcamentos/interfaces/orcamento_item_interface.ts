export interface OrcamentoItemAttributes {
  id: number;
  orcamento_id: number;
  descricao: string;
  quantidade: number;
  valor_unitario: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateOrcamentoItemInput {
  descricao: string;
  quantidade: number;
  valor_unitario: number;
}

export interface UpdateOrcamentoItemInput {
  descricao?: string;
  quantidade?: number;
  valor_unitario?: number;
}
