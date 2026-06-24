import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { EVENTO_MEMBRO_STATUS_VALUES } from '../enum/index.js';
import type { EventoMembroAttributes } from '../interfaces/evento_membro_interface.js';

export type EventoMembroCreationAttributes = Optional<
  EventoMembroAttributes,
  'id' | 'status' | 'created_at' | 'updated_at'
>;

export const EventoMembro = sequelize.define<
  Model<EventoMembroAttributes, EventoMembroCreationAttributes>
>(
  'EventoMembro',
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
    membro_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    funcao_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    valor_diaria_base: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...EVENTO_MEMBRO_STATUS_VALUES),
      allowNull: false,
      defaultValue: 'alocado',
    },
  },
  {
    tableName: 'evento_membros',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
