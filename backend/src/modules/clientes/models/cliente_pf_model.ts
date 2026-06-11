import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { ClientePfAttributes } from '../interfaces/cliente_interface.js';

export type ClientePfCreationAttributes = Optional<ClientePfAttributes, never>;

export const ClientePf = sequelize.define<
  Model<ClientePfAttributes, ClientePfCreationAttributes>
>(
  'ClientePf',
  {
    cliente_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'clientes', key: 'id' },
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    cpf: {
      type: DataTypes.STRING(11),
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: 'clientes_pf',
    underscored: true,
    timestamps: false,
  },
);
