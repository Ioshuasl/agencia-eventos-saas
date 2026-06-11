import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { MembroTagAttributes } from '../interfaces/membro_tag_interface.js';

export type MembroTagCreationAttributes = Optional<
  MembroTagAttributes,
  'id' | 'created_at' | 'updated_at'
>;

export const MembroTag = sequelize.define<
  Model<MembroTagAttributes, MembroTagCreationAttributes>
>(
  'MembroTag',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: 'membro_tags',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
