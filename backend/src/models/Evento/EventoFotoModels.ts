import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { EventoFotoInterface, EventoFotoCreationInterface } from '../../interfaces/Evento/EventoFotoInterface';
import Evento from './EventoModels';
import Promotora from '../Promotora/PromotoraModels';

class EventoFoto extends Model<EventoFotoInterface, EventoFotoCreationInterface> implements EventoFotoInterface {
  public id!: number;
  public evento_id!: number;
  public url_foto!: string;
  public promotora_id_upload!: number | null;
  public readonly data_upload!: Date;
}

EventoFoto.init(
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
    url_foto: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    promotora_id_upload: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Promotora,
        key: 'id',
      },
    },
    data_upload: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'evento_fotos',
    timestamps: true,
    createdAt: 'data_upload', // Mapeamos o 'createdAt' para a nossa coluna
    updatedAt: false, // Não temos a coluna 'updatedAt'
  }
);

export default EventoFoto;