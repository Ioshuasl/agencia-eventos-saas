import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  CLIENTE_CLASSIFICACAO_VALUES,
  CLIENTE_TIPO_VALUES,
} from '../enum/index.js';
import type { ClienteAttributes } from '../interfaces/cliente_interface.js';

export type ClienteCreationAttributes = Optional<
  ClienteAttributes,
  'id' | 'user_id' | 'telefone' | 'email' | 'classificacao' | 'endereco_id' | 'ativo' | 'created_at' | 'updated_at'
>;

export const Cliente = sequelize.define<Model<ClienteAttributes, ClienteCreationAttributes>>(
  'Cliente',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    tipo: {
      type: DataTypes.ENUM(...CLIENTE_TIPO_VALUES),
      allowNull: false,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      unique: true,
    },
    telefone: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    classificacao: {
      type: DataTypes.ENUM(...CLIENTE_CLASSIFICACAO_VALUES),
      allowNull: true,
    },
    endereco_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'clientes',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
