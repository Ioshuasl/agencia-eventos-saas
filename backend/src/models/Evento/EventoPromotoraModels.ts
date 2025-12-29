import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { EventoPromotoraInterface, EventoPromotoraCreationInterface } from '../../interfaces/Evento/EventoPromotoraInterface';
import Evento from './EventoModels';
import Promotora from '../Promotora/PromotoraModels';
import { PromotoraStatusAlocacaoEnum } from '../../enum/PromotoraStatusAlocacaoEnum';
import DiaTrabalhoPromotora from './DiaTrabalhoPromotoraModels';
import Uniforme from './UniformeModels';

class EventoPromotora extends Model<EventoPromotoraInterface, EventoPromotoraCreationInterface> implements EventoPromotoraInterface {
  public id!: number;
  public evento_id!: number;
  public promotora_id!: number;
  public uniforme_id!: number | null;
  public data_pagamento!: Date | null;
  public status_alocacao!: PromotoraStatusAlocacaoEnum;
  declare evento?: Evento;
  declare promotora?: Promotora;
  declare diarias?: DiaTrabalhoPromotora[];
  declare uniforme?: Uniforme;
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
    uniforme_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'uniforme', key: 'id' }
    },
    data_pagamento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status_alocacao: {
      type: DataTypes.ENUM(
        PromotoraStatusAlocacaoEnum.PENDING_CONFIRMATION,
        PromotoraStatusAlocacaoEnum.CONFIRMED,
        PromotoraStatusAlocacaoEnum.NOT_CONFIRMED
      ),
      allowNull: false,
      defaultValue: PromotoraStatusAlocacaoEnum.PENDING_CONFIRMATION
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