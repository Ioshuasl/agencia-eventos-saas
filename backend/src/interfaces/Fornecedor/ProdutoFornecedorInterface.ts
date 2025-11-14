import { Optional } from 'sequelize';

export interface ProdutoFornecedorInterface {
  id: number;
  nome_produto: string;
  categoria_produto: string;
  valor_unitario: number;
  fornecedor_id: number; // Chave estrangeira para o Fornecedor
}

export interface ProdutoFornecedorCreationInterface 
  extends Optional<ProdutoFornecedorInterface, 'id'> {}