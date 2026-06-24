import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { DESPESA_RECORRENTE_PERIODICIDADE_VALUES } from '../enum/index.js';
import type { DespesaRecorrenteAttributes } from '../interfaces/despesa_recorrente_interface.js';

export type DespesaRecorrenteCreationAttributes = Optional<
  DespesaRecorrenteAttributes,
  'id' | 'created_at' | 'updated_at'
>;

export const DespesaRecorrente = sequelize.define<
  Model<DespesaRecorrenteAttributes, DespesaRecorrenteCreationAttributes>
>(
  'DespesaRecorrente',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    descricao: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    periodicidade: {
      type: DataTypes.ENUM(...DESPESA_RECORRENTE_PERIODICIDADE_VALUES),
      allowNull: false,
    },
  },
  {
    tableName: 'despesas_recorrentes',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
