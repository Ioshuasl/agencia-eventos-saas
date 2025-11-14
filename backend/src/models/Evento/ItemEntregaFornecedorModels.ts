// models/ItemEntregaFornecedorModels.ts
import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { ItemEntregaFornecedorInterface, ItemEntregaFornecedorCreationInterface } from '../../interfaces/Evento/ItemEntregaFornecedorInterface';
import EventoFornecedor from './EventoFornecedorModels'; // Importe o pai

class ItemEntregaFornecedor extends Model<ItemEntregaFornecedorInterface, ItemEntregaFornecedorCreationInterface> implements ItemEntregaFornecedorInterface {
  public id!: number;
  public evento_fornecedor_id!: number;
  public nome_produto!: string;
  public data_hora_entrega!: Date;
  public entregue!: boolean;
}

ItemEntregaFornecedor.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: EventoFornecedor,
        key: 'id',
      },
      onDelete: 'CASCADE', // Se o vínculo Evento-Fornecedor for deletado, seus itens somem
    },
    nome_produto: {
      type: new DataTypes.STRING(255),
      allowNull: false,
    },
    data_hora_entrega: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    entregue: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false, // Por padrão, o item não foi entregue
    },
  },
  {
    sequelize,
    tableName: 'item_entrega_fornecedor',
    timestamps: false, // Seguindo seu padrão
  }
);

export default ItemEntregaFornecedor;