import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { PONTO_STATUS_VALIDACAO_VALUES } from '../enum/ponto_status_validacao_enum.js';
import { PONTO_TIPO_VALUES } from '../enum/ponto_tipo_enum.js';
import type { PontoAttributes } from '../interfaces/ponto_interface.js';

export type PontoCreationAttributes = Optional<
  PontoAttributes,
  'id' | 'foto_url' | 'status_validacao' | 'form_version_id' | 'created_at' | 'updated_at'
>;

export const Ponto = sequelize.define<Model<PontoAttributes, PontoCreationAttributes>>(
  'Ponto',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    diaria_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tipo: {
      type: DataTypes.ENUM(...PONTO_TIPO_VALUES),
      allowNull: false,
    },
    data_hora: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    foto_url: {
      type: DataTypes.STRING(2048),
      allowNull: true,
    },
    status_validacao: {
      type: DataTypes.ENUM(...PONTO_STATUS_VALIDACAO_VALUES),
      allowNull: false,
      defaultValue: 'pendente',
    },
    form_version_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'pontos',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
