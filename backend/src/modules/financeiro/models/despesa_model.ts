import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { DESPESA_STATUS, DESPESA_STATUS_VALUES, DESPESA_TIPO_VALUES } from '../enum/index.js';
import type { DespesaAttributes } from '../interfaces/despesa_interface.js';

export type DespesaCreationAttributes = Optional<
  DespesaAttributes,
  | 'id'
  | 'evento_id'
  | 'status'
  | 'categoria_id'
  | 'comprovante_url'
  | 'membro_id'
  | 'fornecedor_id'
  | 'created_at'
  | 'updated_at'
>;

export const Despesa = sequelize.define<Model<DespesaAttributes, DespesaCreationAttributes>>(
  'Despesa',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'eventos', key: 'id' },
    },
    tipo: {
      type: DataTypes.ENUM(...DESPESA_TIPO_VALUES),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...DESPESA_STATUS_VALUES),
      allowNull: false,
      defaultValue: DESPESA_STATUS.PENDENTE,
    },
    categoria_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    comprovante_url: {
      type: DataTypes.STRING(2048),
      allowNull: true,
    },
    membro_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'membros', key: 'id' },
    },
    fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'fornecedores', key: 'id' },
    },
  },
  {
    tableName: 'despesas',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
