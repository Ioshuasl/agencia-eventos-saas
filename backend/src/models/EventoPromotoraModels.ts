import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { EventoPromotoraInterface, EventoPromotoraCreationInterface } from '../interfaces/EventoPromotoraInterface';
import Evento from './EventoModels';
import Promotora from './PromotoraModels';

class EventoPromotora extends Model<EventoPromotoraInterface, EventoPromotoraCreationInterface> implements EventoPromotoraInterface {
  public id!: number;
  public evento_id!: number;
  public promotora_id!: number;
  public cache!: number | null;
  public gastos_extras!: number;
  public descontos!: number;
  public fotos!: string | null;
  public relatorio!: string | null;
  public readonly valor_pago!: number; // readonly pois é gerado
  public data_pagamento!: Date | null;
}

EventoPromotora.init(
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
    promotora_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Promotora,
        key: 'id',
      },
    },
    cache: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    gastos_extras: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.00,
    },
    descontos: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.00,
    },
    fotos: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    relatorio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    valor_pago: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true, // No model, allowNull para campos gerados
    },
    data_pagamento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'evento_promotora',
    timestamps: false,
    indexes: [ // Adicionando o constraint UNIQUE que existe no SQL
      {
        unique: true,
        fields: ['evento_id', 'promotora_id']
      }
    ]
  }
);

export default EventoPromotora;