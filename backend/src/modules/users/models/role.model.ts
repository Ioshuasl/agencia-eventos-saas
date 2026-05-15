import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { RoleAttributes } from '../interfaces/role.interface.js';

export type RoleCreationAttributes = Optional<
  RoleAttributes,
  'id' | 'created_at' | 'updated_at'
>;

export const Role = sequelize.define<Model<RoleAttributes, RoleCreationAttributes>>(
  'Role',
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
    tableName: 'roles',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
