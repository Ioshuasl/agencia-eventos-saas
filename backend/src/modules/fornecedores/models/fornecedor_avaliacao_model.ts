import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { FornecedorAvaliacaoAttributes } from '../interfaces/fornecedor_avaliacao_interface.js';

export type FornecedorAvaliacaoCreationAttributes = Optional<
  FornecedorAvaliacaoAttributes,
  'id' | 'comentario' | 'avaliado_em'
>;

export const FornecedorAvaliacao = sequelize.define<
  Model<FornecedorAvaliacaoAttributes, FornecedorAvaliacaoCreationAttributes>
>(
  'FornecedorAvaliacao',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'fornecedores', key: 'id' },
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'eventos', key: 'id' },
    },
    nota: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1, max: 5 },
    },
    comentario: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    avaliado_por: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    avaliado_em: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'fornecedor_avaliacoes',
    underscored: true,
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['fornecedor_id', 'evento_id'],
        name: 'fornecedor_avaliacoes_fornecedor_evento_unique',
      },
    ],
  },
);
