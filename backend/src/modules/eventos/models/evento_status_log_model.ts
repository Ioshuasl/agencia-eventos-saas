import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { EVENTO_STATUS_VALUES } from '../enum/index.js';
import type { EventoStatusLogAttributes } from '../interfaces/evento_status_log_interface.js';

export type EventoStatusLogCreationAttributes = Optional<
  EventoStatusLogAttributes,
  'id' | 'changed_at'
>;

export const EventoStatusLog = sequelize.define<
  Model<EventoStatusLogAttributes, EventoStatusLogCreationAttributes>
>(
  'EventoStatusLog',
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
    status: {
      type: DataTypes.ENUM(...EVENTO_STATUS_VALUES),
      allowNull: false,
    },
    changed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'evento_status_log',
    underscored: true,
    timestamps: false,
  },
);
