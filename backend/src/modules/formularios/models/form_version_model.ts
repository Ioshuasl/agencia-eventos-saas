import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { FORM_VERSION_CONTEXTO_TIPO_VALUES } from '../enum/index.js';
import type { FormVersionAttributes } from '../interfaces/form_version_interface.js';

export type FormVersionCreationAttributes = Optional<
  FormVersionAttributes,
  'id' | 'contexto_tipo' | 'contexto_ref' | 'bloqueada' | 'criado_em'
>;

export const FormVersion = sequelize.define<
  Model<FormVersionAttributes, FormVersionCreationAttributes>
>(
  'FormVersion',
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
    versao: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    contexto_tipo: {
      type: DataTypes.ENUM(...FORM_VERSION_CONTEXTO_TIPO_VALUES),
      allowNull: true,
    },
    contexto_ref: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    bloqueada: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'form_versions',
    underscored: true,
    timestamps: true,
    createdAt: 'criado_em',
    updatedAt: false,
  },
);
