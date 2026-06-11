import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { UF_VALUES } from '../enum/index.js';
import type { EnderecoAttributes } from '../interfaces/endereco_interface.js';

export type EnderecoCreationAttributes = Optional<
  EnderecoAttributes,
  'id' | 'complemento' | 'created_at' | 'updated_at'
>;

export const Endereco = sequelize.define<
  Model<EnderecoAttributes, EnderecoCreationAttributes>
>(
  'Endereco',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    cep: {
      type: DataTypes.STRING(8),
      allowNull: false,
    },
    logradouro: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    numero: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    complemento: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    bairro: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    cidade: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    uf: {
      type: DataTypes.ENUM(...UF_VALUES),
      allowNull: false,
    },
  },
  {
    tableName: 'enderecos',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
