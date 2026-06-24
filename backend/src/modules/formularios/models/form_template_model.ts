import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { FORM_TEMPLATE_TIPO_VALUES } from '../enum/index.js';
import type { FormTemplateAttributes } from '../interfaces/form_template_interface.js';

export type FormTemplateCreationAttributes = Optional<
  FormTemplateAttributes,
  'id' | 'ativo' | 'created_at' | 'updated_at'
>;

export const FormTemplate = sequelize.define<
  Model<FormTemplateAttributes, FormTemplateCreationAttributes>
>(
  'FormTemplate',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    tipo: {
      type: DataTypes.ENUM(...FORM_TEMPLATE_TIPO_VALUES),
      allowNull: false,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'form_templates',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
