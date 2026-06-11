import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES } from '../enum/index.js';
import type { EventoCronogramaEtapaAttributes } from '../interfaces/evento_cronograma_interface.js';

export type EventoCronogramaEtapaCreationAttributes = Optional<
  EventoCronogramaEtapaAttributes,
  'id' | 'descricao' | 'ordem' | 'responsavel_user_id' | 'status' | 'created_at' | 'updated_at'
>;

export const EventoCronogramaEtapa = sequelize.define<
  Model<EventoCronogramaEtapaAttributes, EventoCronogramaEtapaCreationAttributes>
>(
  'EventoCronogramaEtapa',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    titulo: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    data_prevista: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    ordem: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    responsavel_user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(...EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES),
      allowNull: false,
      defaultValue: 'pendente',
    },
  },
  {
    tableName: 'evento_cronograma_etapas',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
