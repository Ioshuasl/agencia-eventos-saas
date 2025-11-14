// interfaces/ItemEntregaFornecedorInterface.ts
import { Optional } from 'sequelize';

export interface ItemEntregaFornecedorInterface {
  id: number;
  evento_fornecedor_id: number; // Chave estrangeira para EventoFornecedor
  nome_produto: string;
  data_hora_entrega: Date;
  entregue: boolean;
}

export interface ItemEntregaFornecedorCreationInterface
  extends Optional<ItemEntregaFornecedorInterface, 'id' | 'entregue'> {}