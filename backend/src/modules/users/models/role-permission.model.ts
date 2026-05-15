import { DataTypes, Model } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { RolePermissionAttributes } from '../interfaces/role-permission.interface.js';

export const RolePermission = sequelize.define<Model<RolePermissionAttributes>>(
  'RolePermission',
  {
    role_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: { model: 'roles', key: 'id' },
    },
    permission_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: { model: 'permissions', key: 'id' },
    },
  },
  {
    tableName: 'role_permissions',
    underscored: true,
    timestamps: false,
  },
);
