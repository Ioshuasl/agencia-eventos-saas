import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  RECEITA_PARCELA_STATUS,
  RECEITA_PARCELA_STATUS_VALUES,
} from '../enum/index.js';
import type { ReceitaParcelaAttributes } from '../interfaces/receita_parcela_interface.js';

export type ReceitaParcelaCreationAttributes = Optional<
  ReceitaParcelaAttributes,
  'id' | 'status' | 'categoria_id' | 'created_at' | 'updated_at'
>;

export const ReceitaParcela = sequelize.define<
  Model<ReceitaParcelaAttributes, ReceitaParcelaCreationAttributes>
>(
  'ReceitaParcela',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    receita_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'receitas', key: 'id' },
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    vencimento: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...RECEITA_PARCELA_STATUS_VALUES),
      allowNull: false,
      defaultValue: RECEITA_PARCELA_STATUS.PENDENTE,
    },
    categoria_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'receita_parcelas',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
