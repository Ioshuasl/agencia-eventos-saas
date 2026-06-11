/** Função operacional da equipe (`funcoes`) — promotora, supervisor, etc. (RF010). */
export interface FuncaoAttributes {
  id: number;
  nome: string;
  descricao: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateFuncaoInput {
  nome: string;
  descricao?: string | null;
}

export interface UpdateFuncaoInput {
  nome?: string;
  descricao?: string | null;
}

export interface ListFuncoesFilters {
  search?: string;
}
