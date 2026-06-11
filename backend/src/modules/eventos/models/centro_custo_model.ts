import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { CentroCustoAttributes } from '../interfaces/evento_budget_interface.js';

export type CentroCustoCreationAttributes = Optional<
  CentroCustoAttributes,
  'id' | 'descricao' | 'ativo' | 'created_at' | 'updated_at'
>;

export const CentroCusto = sequelize.define<
  Model<CentroCustoAttributes, CentroCustoCreationAttributes>
>(
  'CentroCusto',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'centros_custo',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
