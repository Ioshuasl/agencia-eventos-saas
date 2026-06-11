import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { OrcamentoItemAttributes } from '../interfaces/orcamento_item_interface.js';

export type OrcamentoItemCreationAttributes = Optional<
  OrcamentoItemAttributes,
  'id' | 'created_at' | 'updated_at'
>;

export const OrcamentoItem = sequelize.define<
  Model<OrcamentoItemAttributes, OrcamentoItemCreationAttributes>
>(
  'OrcamentoItem',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    orcamento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    descricao: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    quantidade: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    valor_unitario: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
  },
  {
    tableName: 'orcamento_itens',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
