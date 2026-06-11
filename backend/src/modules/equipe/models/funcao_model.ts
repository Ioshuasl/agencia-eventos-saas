import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FuncaoAttributes } from '../interfaces/funcao_interface.js';

export type FuncaoCreationAttributes = Optional<
  FuncaoAttributes,
  'id' | 'descricao' | 'created_at' | 'updated_at'
>;

export const Funcao = sequelize.define<Model<FuncaoAttributes, FuncaoCreationAttributes>>(
  'Funcao',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'funcoes',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
