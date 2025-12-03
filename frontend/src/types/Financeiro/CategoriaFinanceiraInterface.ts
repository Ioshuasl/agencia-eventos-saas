export interface CategoriaFinanceiraInterface {
  id: number;
  nome: string;
  descricao: string | null;
  ativa: boolean;
  created_at?: string;
  updated_at?: string;
}