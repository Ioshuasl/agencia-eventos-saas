import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { ClienteRepresentanteAttributes } from '../interfaces/cliente_representante_interface.js';

export type ClienteRepresentanteCreationAttributes = Optional<
  ClienteRepresentanteAttributes,
  'id' | 'user_id' | 'telefone' | 'email' | 'cargo' | 'principal' | 'ativo'
>;

export const ClientePjRepresentante = sequelize.define<
  Model<ClienteRepresentanteAttributes, ClienteRepresentanteCreationAttributes>
>(
  'ClientePjRepresentante',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    cliente_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'clientes', key: 'id' },
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      unique: true,
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    cpf: {
      type: DataTypes.STRING(11),
      allowNull: false,
    },
    telefone: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    cargo: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    principal: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'clientes_pj_representantes',
    underscored: true,
    timestamps: false,
  },
);
