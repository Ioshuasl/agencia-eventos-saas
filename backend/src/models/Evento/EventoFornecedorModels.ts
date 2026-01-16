import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { EventoFornecedorInterface, EventoFornecedorCreationInterface } from '../../interfaces/Evento/EventoFornecedorInterface';
import Evento from './EventoModels';
import Fornecedor from '../Fornecedor/FornecedorModels';

class EventoFornecedor extends Model<EventoFornecedorInterface, EventoFornecedorCreationInterface> implements EventoFornecedorInterface {
  public id!: number;
  public evento_id!: number;
  public fornecedor_id!: number;
  public valor!: number;
  public data_previsao_pagamento!: Date | null;
  public observacao!: string | null; // <-- ADICIONADO
    
  fornecedor: any;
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
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    data_previsao_pagamento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    observacao: { // <-- ADICIONADO
      type: DataTypes.TEXT, // Tipo TEXT para textos longos
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'evento_fornecedor',
    timestamps: false,
    indexes: [ 
      {
        unique: true,
        fields: ['evento_id', 'fornecedor_id'] 
      }
    ]
  }
);

export default EventoFornecedor;