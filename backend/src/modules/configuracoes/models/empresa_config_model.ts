import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { EmpresaConfigAttributes } from '../interfaces/empresa_config_interface.js';

export type EmpresaConfigCreationAttributes = Optional<
  EmpresaConfigAttributes,
  | 'id'
  | 'endereco_id'
  | 'logo_url'
  | 'cor_primaria'
  | 'cor_secundaria'
  | 'updated_at'
>;

export const EmpresaConfig = sequelize.define<
  Model<EmpresaConfigAttributes, EmpresaConfigCreationAttributes>
>(
  'EmpresaConfig',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    razao_social: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: '',
    },
    nome_fantasia: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: '',
    },
    cnpj: {
      type: DataTypes.STRING(14),
      allowNull: false,
      defaultValue: '',
    },
    telefone: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: '',
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: '',
    },
    endereco_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'enderecos', key: 'id' },
    },
    logo_url: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
    cor_primaria: {
      type: DataTypes.STRING(7),
      allowNull: true,
    },
    cor_secundaria: {
      type: DataTypes.STRING(7),
      allowNull: true,
    },
    autocadastro_cliente_ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    autocadastro_fornecedor_ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    autocadastro_membro_ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    portal_cliente_habilitado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    portal_fornecedor_habilitado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'empresa_config',
    underscored: true,
    timestamps: true,
    createdAt: false,
    updatedAt: 'updated_at',
  },
);
