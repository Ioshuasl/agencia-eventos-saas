import { DataTypes, Model } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { UserRoleAttributes } from '../interfaces/user-role.interface.js';

export const UserRole = sequelize.define<Model<UserRoleAttributes>>(
  'UserRole',
  {
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: { model: 'users', key: 'id' },
    },
    role_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: { model: 'roles', key: 'id' },
    },
  },
  {
    tableName: 'user_roles',
    underscored: true,
    timestamps: false,
  },
);
