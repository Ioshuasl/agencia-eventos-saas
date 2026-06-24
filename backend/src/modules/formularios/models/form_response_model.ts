import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FormResponseAttributes } from '../interfaces/form_response_interface.js';

export type FormResponseCreationAttributes = Optional<
  FormResponseAttributes,
  'id' | 'diaria_id' | 'ponto_id' | 'enviado_em'
>;

export const FormResponse = sequelize.define<
  Model<FormResponseAttributes, FormResponseCreationAttributes>
>(
  'FormResponse',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    form_version_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    diaria_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    ponto_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: 'form_responses',
    underscored: true,
    timestamps: true,
    createdAt: 'enviado_em',
    updatedAt: false,
  },
);
