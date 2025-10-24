import { Optional } from 'sequelize';

export interface FornecedorInterface {
  id: number;
  nome: string;
  cnpj: string;
  telefone: string;
  endereco_id: number;
  categoriaFornecedor_id: number;
}

export interface FornecedorCreationInterface extends Optional<FornecedorInterface, 'id'> {}