export interface FornecedorAvaliacaoAttributes {
  id: number;
  fornecedor_id: number;
  evento_id: number;
  nota: number;
  comentario: string | null;
  avaliado_por: number;
  avaliado_em: Date;
}

export interface FornecedorAvaliacaoPublic extends FornecedorAvaliacaoAttributes {
  avaliado_em: Date;
}

export interface CreateFornecedorAvaliacaoInput {
  evento_id: number;
  nota: number;
  comentario?: string | null;
}
