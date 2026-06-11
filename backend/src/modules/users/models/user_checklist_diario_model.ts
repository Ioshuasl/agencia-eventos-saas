import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { UserChecklistDiarioAttributes } from '../interfaces/user_checklist_diario_interface.js';

export type UserChecklistDiarioCreationAttributes = Optional<
  UserChecklistDiarioAttributes,
  'id' | 'concluido' | 'concluido_em' | 'created_at' | 'updated_at'
>;

export const UserChecklistDiario = sequelize.define<
  Model<UserChecklistDiarioAttributes, UserChecklistDiarioCreationAttributes>
>(
  'UserChecklistDiario',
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
    data: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    descricao: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    concluido: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    concluido_em: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'user_checklist_diario',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
