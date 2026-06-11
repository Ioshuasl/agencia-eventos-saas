import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { UsuarioAdminAttributes } from '../interfaces/usuario_admin_interface.js';

export type UsuarioAdminCreationAttributes = Optional<
  UsuarioAdminAttributes,
  'id' | 'telefone' | 'cargo_id' | 'endereco_id' | 'created_at' | 'updated_at'
>;

export const UsuarioAdmin = sequelize.define<
  Model<UsuarioAdminAttributes, UsuarioAdminCreationAttributes>
>(
  'UsuarioAdmin',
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
    cargo_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'cargos', key: 'id' },
    },
    endereco_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'enderecos', key: 'id' },
    },
  },
  {
    tableName: 'usuarios_admin',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
