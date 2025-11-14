import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { EventoPromotoraInterface, EventoPromotoraCreationInterface } from '../../interfaces/Evento/EventoPromotoraInterface';
import Evento from './EventoModels';
import Promotora from '../Promotora/PromotoraModels';

class EventoPromotora extends Model<EventoPromotoraInterface, EventoPromotoraCreationInterface> implements EventoPromotoraInterface {
  public id!: number;
  public evento_id!: number;
  public promotora_id!: number;
  public data_pagamento!: Date | null;
  public status_alocacao!: string;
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

    data_pagamento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status_alocacao: {
      type: new DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'Confirmada' // Valor padrão
    }
  },
  {
    sequelize,
    tableName: 'evento_promotora',
    timestamps: false,
    indexes: [ // Mantém a regra de negócio: promotora não pode ser add 2x no mesmo evento
      {
        unique: true,
        fields: ['evento_id', 'promotora_id']
      }
    ]
  }
);

export default EventoPromotora;