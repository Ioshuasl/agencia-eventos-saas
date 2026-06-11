import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { UserActivityLogAttributes } from '../interfaces/user_activity_log_interface.js';

export type UserActivityLogCreationAttributes = Optional<
  UserActivityLogAttributes,
  'id' | 'entidade_id' | 'metadata' | 'ip' | 'created_at'
>;

export const UserActivityLog = sequelize.define<
  Model<UserActivityLogAttributes, UserActivityLogCreationAttributes>
>(
  'UserActivityLog',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    acao: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    entidade: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    entidade_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    ip: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
  },
  {
    tableName: 'user_activity_log',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  },
);
