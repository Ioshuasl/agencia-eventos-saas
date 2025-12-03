import { Optional } from 'sequelize';

export interface CategoriaFinanceiraInterface {
  id: number;
  nome: string;
  descricao: string | null;
  ativa: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface CategoriaFinanceiraCreationAttributes extends Optional<CategoriaFinanceiraInterface, 'id' | 'created_at' | 'updated_at'> {}