import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { MembroAttributes } from '../interfaces/membro.interface.js';

export type MembroCreationAttributes = Optional<
  MembroAttributes,
  'id' | 'created_at' | 'updated_at'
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
      allowNull: false,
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
      type: DataTypes.ENUM('freelancer', 'fixo'),
      allowNull: false,
    },
    funcao_padrao_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      // Tabela `funcoes` será modelada no módulo equipe; FK só na migration.
      // references omitidas até evitar ciclo Sequelize.
    },
    observacoes: {
      type: DataTypes.TEXT,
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
