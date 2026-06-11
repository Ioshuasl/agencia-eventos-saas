import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { RECEITA_STATUS, RECEITA_STATUS_VALUES } from '../enum/index.js';
import type { ReceitaAttributes } from '../interfaces/receita_interface.js';

export type ReceitaCreationAttributes = Optional<
  ReceitaAttributes,
  'id' | 'orcamento_id' | 'status' | 'created_at' | 'updated_at'
>;

export const Receita = sequelize.define<Model<ReceitaAttributes, ReceitaCreationAttributes>>(
  'Receita',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'eventos', key: 'id' },
    },
    cliente_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'clientes', key: 'id' },
    },
    orcamento_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'orcamentos', key: 'id' },
    },
    valor_total: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...RECEITA_STATUS_VALUES),
      allowNull: false,
      defaultValue: RECEITA_STATUS.PENDENTE,
    },
  },
  {
    tableName: 'receitas',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
