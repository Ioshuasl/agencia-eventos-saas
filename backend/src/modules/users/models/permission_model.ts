import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { PermissionAttributes } from '../interfaces/permission_interface.js';

export type PermissionCreationAttributes = Optional<
  PermissionAttributes,
  'id' | 'created_at' | 'updated_at'
>;

export const Permission = sequelize.define<
  Model<PermissionAttributes, PermissionCreationAttributes>
>(
  'Permission',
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
    tableName: 'permissions',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
