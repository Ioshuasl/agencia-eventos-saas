import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FornecedorContatoAttributes } from '../interfaces/fornecedor_contato_interface.js';

export type FornecedorContatoCreationAttributes = Optional<
  FornecedorContatoAttributes,
  'id' | 'cargo' | 'email' | 'principal'
>;

export const FornecedorContato = sequelize.define<
  Model<FornecedorContatoAttributes, FornecedorContatoCreationAttributes>
>(
  'FornecedorContato',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'fornecedores', key: 'id' },
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    cargo: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    telefone: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    principal: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'fornecedor_contatos',
    underscored: true,
    timestamps: false,
  },
);
