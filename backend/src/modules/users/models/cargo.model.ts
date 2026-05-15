import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { CargoAttributes } from '../interfaces/cargo.interface.js';

export type CargoCreationAttributes = Optional<
  CargoAttributes,
  'id' | 'created_at' | 'updated_at'
>;

export const Cargo = sequelize.define<Model<CargoAttributes, CargoCreationAttributes>>(
  'Cargo',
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
  },
  {
    tableName: 'cargos',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
