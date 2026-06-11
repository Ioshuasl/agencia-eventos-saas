import { DataTypes, Model } from 'sequelize';
import sequelize from '../../../shared/config/database.js';

export interface MembroTagVinculoAttributes {
  membro_id: number;
  tag_id: number;
}

export const MembroTagVinculo = sequelize.define<Model<MembroTagVinculoAttributes>>(
  'MembroTagVinculo',
  {
    membro_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: { model: 'membros', key: 'id' },
    },
    tag_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: { model: 'membro_tags', key: 'id' },
    },
  },
  {
    tableName: 'membros_tags',
    underscored: true,
    timestamps: false,
  },
);
