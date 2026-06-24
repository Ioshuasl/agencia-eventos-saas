import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FormResponseItemAttributes } from '../interfaces/form_response_interface.js';

export type FormResponseItemCreationAttributes = Optional<
  FormResponseItemAttributes,
  | 'id'
  | 'valor_texto'
  | 'valor_numero'
  | 'valor_data'
  | 'valor_booleano'
  | 'valor_imagem_url'
>;

export const FormResponseItem = sequelize.define<
  Model<FormResponseItemAttributes, FormResponseItemCreationAttributes>
>(
  'FormResponseItem',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    response_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    field_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    valor_texto: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    valor_numero: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: true,
    },
    valor_data: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    valor_booleano: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },
    valor_imagem_url: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
  },
  {
    tableName: 'form_response_items',
    underscored: true,
    timestamps: false,
  },
);
