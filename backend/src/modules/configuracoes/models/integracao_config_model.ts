import { DataTypes, Model, type Optional } from 'sequelize';

import sequelize from '../../../shared/config/database.js';
import { INTEGRACAO_PROVEDOR_VALUES } from '../enum/integracao_provedor_enum.js';
import type { IntegracaoConfigAttributes } from '../interfaces/integracao_config_interface.js';

export type IntegracaoConfigCreationAttributes = Optional<
  IntegracaoConfigAttributes,
  'id' | 'updated_at'
>;

export const IntegracaoConfig = sequelize.define<
  Model<IntegracaoConfigAttributes, IntegracaoConfigCreationAttributes>
>(
  'IntegracaoConfig',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    provedor: {
      type: DataTypes.ENUM(...INTEGRACAO_PROVEDOR_VALUES),
      allowNull: false,
    },
    chave: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    valor: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'integracao_config',
    underscored: true,
    timestamps: true,
    createdAt: false,
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['provedor', 'chave'],
        name: 'integracao_config_provedor_chave_unique',
      },
    ],
  },
);
