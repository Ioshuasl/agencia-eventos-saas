/** Ponto de contato do fornecedor (`fornecedor_contatos`) — sem login. */

export interface FornecedorContatoAttributes {
  id: number;
  fornecedor_id: number;
  nome: string;
  cargo: string | null;
  telefone: string;
  email: string | null;
  principal: boolean;
}

export interface CreateFornecedorContatoInput {
  nome: string;
  telefone: string;
  cargo?: string | null;
  email?: string | null;
  principal?: boolean;
}

export type UpdateFornecedorContatoInput = Partial<CreateFornecedorContatoInput>;

export interface ListFornecedorContatosFilters {
  fornecedor_id: number;
}
