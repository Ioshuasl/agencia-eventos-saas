import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { ClientePjAttributes } from '../interfaces/cliente_interface.js';

export type ClientePjCreationAttributes = Optional<
  ClientePjAttributes,
  'nome_fantasia'
>;

export const ClientePj = sequelize.define<
  Model<ClientePjAttributes, ClientePjCreationAttributes>
>(
  'ClientePj',
  {
    cliente_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'clientes', key: 'id' },
    },
    razao_social: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    nome_fantasia: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    cnpj: {
      type: DataTypes.STRING(14),
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: 'clientes_pj',
    underscored: true,
    timestamps: false,
  },
);
