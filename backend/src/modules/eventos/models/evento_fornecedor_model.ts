import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { EventoFornecedorAttributes } from '../interfaces/evento_fornecedor_interface.js';

export type EventoFornecedorCreationAttributes = Optional<
  EventoFornecedorAttributes,
  'id' | 'rota_entrega' | 'area' | 'created_at' | 'updated_at'
>;

export const EventoFornecedor = sequelize.define<
  Model<EventoFornecedorAttributes, EventoFornecedorCreationAttributes>
>(
  'EventoFornecedor',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    descricao: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    custo: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    rota_entrega: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    area: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'evento_fornecedores',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
