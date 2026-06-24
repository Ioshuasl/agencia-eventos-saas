import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { FORM_FIELD_TIPO_VALUES } from '../enum/index.js';
import type { FormVersionFieldAttributes } from '../interfaces/form_version_interface.js';

export type FormVersionFieldCreationAttributes = Optional<
  FormVersionFieldAttributes,
  'id' | 'obrigatorio'
>;

export const FormVersionField = sequelize.define<
  Model<FormVersionFieldAttributes, FormVersionFieldCreationAttributes>
>(
  'FormVersionField',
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
    tableName: 'form_version_fields',
    underscored: true,
    timestamps: false,
  },
);
