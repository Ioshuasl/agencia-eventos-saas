export interface EventoFornecedorAttributes {
  id: number;
  evento_id: number;
  fornecedor_id: number;
  descricao: string;
  custo: number;
  rota_entrega: string | null;
  area: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateEventoFornecedorInput {
  fornecedor_id: number;
  descricao: string;
  custo: number;
  rota_entrega?: string | null;
  area?: string | null;
}

export interface UpdateEventoFornecedorInput {
  fornecedor_id?: number;
  descricao?: string;
  custo?: number;
  rota_entrega?: string | null;
  area?: string | null;
}
