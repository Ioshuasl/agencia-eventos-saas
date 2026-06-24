import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { MEMBRO_FOTO_TIPO_VALUES } from '../enum/membro_foto_tipo_enum.js';
import type { MembroFotoAttributes } from '../interfaces/membro_foto_interface.js';

export type MembroFotoCreationAttributes = Optional<
  MembroFotoAttributes,
  'id' | 'ordem' | 'created_at'
>;

export const MembroFoto = sequelize.define<
  Model<MembroFotoAttributes, MembroFotoCreationAttributes>
>(
  'MembroFoto',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    membro_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tipo: {
      type: DataTypes.ENUM(...MEMBRO_FOTO_TIPO_VALUES),
      allowNull: false,
    },
    foto_url: {
      type: DataTypes.STRING(2048),
      allowNull: false,
    },
    ordem: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: 'membro_fotos',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  },
);
