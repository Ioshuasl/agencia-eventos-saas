import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  EVENTO_DURACAO_TIPO_VALUES,
  EVENTO_STATUS,
  EVENTO_STATUS_VALUES,
} from '../enum/index.js';
import type { EventoAttributes } from '../interfaces/evento_interface.js';

export type EventoCreationAttributes = Optional<
  EventoAttributes,
  | 'id'
  | 'descricao'
  | 'status'
  | 'duracao_tipo'
  | 'centro_custo_id'
  | 'valor_previsto'
  | 'valor_realizado'
  | 'created_at'
  | 'updated_at'
>;

export const Evento = sequelize.define<Model<EventoAttributes, EventoCreationAttributes>>(
  'Evento',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    orcamento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    data_inicio: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    data_fim: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...EVENTO_STATUS_VALUES),
      allowNull: false,
      defaultValue: EVENTO_STATUS.PLANEJAMENTO,
    },
    duracao_tipo: {
      type: DataTypes.ENUM(...EVENTO_DURACAO_TIPO_VALUES),
      allowNull: true,
    },
    centro_custo_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    valor_previsto: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    valor_realizado: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName: 'eventos',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
