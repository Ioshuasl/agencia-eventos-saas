import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { USER_TIPO_VALUES } from '../enum/index.js';
import type { UserAttributes } from '../interfaces/user_interface.js';

export type UserCreationAttributes = Optional<
  UserAttributes,
  'id' | 'username' | 'senha_hash' | 'created_at' | 'updated_at'
>;

export const User = sequelize.define<Model<UserAttributes, UserCreationAttributes>>(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    username: {
      type: DataTypes.STRING(120),
      allowNull: true,
      unique: true,
    },
    senha_hash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    tipo: {
      type: DataTypes.ENUM(...USER_TIPO_VALUES),
      allowNull: false,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'users',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
