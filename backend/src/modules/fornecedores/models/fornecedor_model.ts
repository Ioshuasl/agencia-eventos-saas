import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FornecedorAttributes } from '../interfaces/fornecedor_interface.js';

export type FornecedorCreationAttributes = Optional<
  FornecedorAttributes,
  'id' | 'user_id' | 'telefone' | 'email' | 'endereco_id' | 'ativo' | 'nota_media' | 'created_at' | 'updated_at'
>;

export const Fornecedor = sequelize.define<
  Model<FornecedorAttributes, FornecedorCreationAttributes>
>(
  'Fornecedor',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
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
    cnpj: {
      type: DataTypes.STRING(14),
      allowNull: false,
      unique: true,
    },
    telefone: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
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
    nota_media: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
    },
  },
  {
    tableName: 'fornecedores',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
