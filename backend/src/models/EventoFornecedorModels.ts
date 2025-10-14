import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { EventoFornecedorInterface, EventoFornecedorCreationInterface } from '../interfaces/EventoFornecedorInterface';
import Evento from './EventoModels';
import Fornecedor from './FornecedorModels';

class EventoFornecedor extends Model<EventoFornecedorInterface, EventoFornecedorCreationInterface> implements EventoFornecedorInterface {
  public id!: number;
  public evento_id!: number;
  public fornecedor_id!: number;
  public item_descricao!: string;
  public valor!: number;
  public data_pagamento!: Date | null;
}

EventoFornecedor.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Evento,
        key: 'id',
      },
    },
    fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Fornecedor,
        key: 'id',
      },
    },
    item_descricao: {
      type: new DataTypes.STRING(200),
      allowNull: false,
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    data_pagamento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'evento_fornecedor',
    timestamps: false,
    indexes: [ // Adicionando o constraint UNIQUE que existe no SQL
      {
        unique: true,
        fields: ['evento_id', 'fornecedor_id', 'item_descricao']
      }
    ]
  }
);

export default EventoFornecedor;