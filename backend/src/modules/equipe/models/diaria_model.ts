import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { DIARIA_TIPO_PAGAMENTO_VALUES } from '../enum/diaria_tipo_pagamento_enum.js';
import type { DiariaAttributes } from '../interfaces/diaria_interface.js';

export type DiariaCreationAttributes = Optional<
  DiariaAttributes,
  'id' | 'hora_intervalo_inicio' | 'hora_intervalo_fim' | 'created_at' | 'updated_at'
>;

export const Diaria = sequelize.define<Model<DiariaAttributes, DiariaCreationAttributes>>(
  'Diaria',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_membro_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    data: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    hora_inicio: {
      type: DataTypes.STRING(5),
      allowNull: false,
    },
    hora_fim: {
      type: DataTypes.STRING(5),
      allowNull: false,
    },
    hora_intervalo_inicio: {
      type: DataTypes.STRING(5),
      allowNull: true,
    },
    hora_intervalo_fim: {
      type: DataTypes.STRING(5),
      allowNull: true,
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    tipo_pagamento: {
      type: DataTypes.ENUM(...DIARIA_TIPO_PAGAMENTO_VALUES),
      allowNull: false,
    },
  },
  {
    tableName: 'diarias',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
