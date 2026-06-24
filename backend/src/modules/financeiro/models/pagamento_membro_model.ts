import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { PagamentoMembroAttributes } from '../interfaces/pagamento_membro_interface.js';

export type PagamentoMembroCreationAttributes = Optional<
  PagamentoMembroAttributes,
  'id' | 'valor_pago' | 'saldo' | 'created_at' | 'updated_at'
>;

export const PagamentoMembro = sequelize.define<
  Model<PagamentoMembroAttributes, PagamentoMembroCreationAttributes>
>(
  'PagamentoMembro',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    membro_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'membros', key: 'id' },
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'eventos', key: 'id' },
    },
    valor_total: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    valor_pago: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    saldo: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
  },
  {
    tableName: 'pagamentos_membros',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['membro_id', 'evento_id'],
        name: 'pagamentos_membros_membro_evento_unique',
      },
    ],
  },
);
