import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { MEMBRO_TIPO_VALUES, PIX_TIPO_VALUES } from '../enum/index.js';
import type { MembroAttributes } from '../interfaces/membro_interface.js';

export type MembroCreationAttributes = Optional<
  MembroAttributes,
  | 'id'
  | 'user_id'
  | 'telefone'
  | 'funcao_padrao_id'
  | 'observacoes'
  | 'endereco_id'
  | 'pix_chave'
  | 'pix_tipo'
  | 'banco'
  | 'agencia'
  | 'conta'
  | 'created_at'
  | 'updated_at'
>;

export const Membro = sequelize.define<Model<MembroAttributes, MembroCreationAttributes>>(
  'Membro',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      unique: true,
      references: { model: 'users', key: 'id' },
    },
    nome: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    cpf: {
      type: DataTypes.STRING(14),
      allowNull: false,
    },
    telefone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    tipo: {
      type: DataTypes.ENUM(...MEMBRO_TIPO_VALUES),
      allowNull: false,
    },
    funcao_padrao_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'funcoes', key: 'id' },
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    endereco_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'enderecos', key: 'id' },
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    pix_chave: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    pix_tipo: {
      type: DataTypes.ENUM(...PIX_TIPO_VALUES),
      allowNull: true,
    },
    banco: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    agencia: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    conta: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
  },
  {
    tableName: 'membros',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
