import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { EventoBudgetItemAttributes } from '../interfaces/evento_budget_interface.js';

export type EventoBudgetItemCreationAttributes = Optional<
  EventoBudgetItemAttributes,
  'id' | 'centro_custo_id' | 'valor_realizado' | 'created_at' | 'updated_at'
>;

export const EventoBudgetItem = sequelize.define<
  Model<EventoBudgetItemAttributes, EventoBudgetItemCreationAttributes>
>(
  'EventoBudgetItem',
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
    centro_custo_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    descricao: {
      type: DataTypes.STRING(500),
      allowNull: false,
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
    tableName: 'evento_budget_itens',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
