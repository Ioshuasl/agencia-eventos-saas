import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { FORM_FIELD_TIPO_VALUES } from '../enum/index.js';
import type { FormFieldAttributes } from '../interfaces/form_field_interface.js';

export type FormFieldCreationAttributes = Optional<
  FormFieldAttributes,
  'id' | 'obrigatorio' | 'created_at' | 'updated_at'
>;

export const FormField = sequelize.define<Model<FormFieldAttributes, FormFieldCreationAttributes>>(
  'FormField',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    template_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    label: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    tipo: {
      type: DataTypes.ENUM(...FORM_FIELD_TIPO_VALUES),
      allowNull: false,
    },
    obrigatorio: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    ordem: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: 'form_fields',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
