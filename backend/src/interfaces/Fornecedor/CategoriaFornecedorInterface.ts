import { Optional } from 'sequelize';

export interface CategoriaFornecedorInterface {
  id: number;
  nome: string;
}

export interface CategoriaFornecedorCreationInterface 
  extends Optional<CategoriaFornecedorInterface, 'id'> {}