import { DataTypes, Model, type Optional } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { ORCAMENTO_STATUS, ORCAMENTO_STATUS_VALUES } from '../enum/index.js';
import type { OrcamentoAttributes } from '../interfaces/orcamento_interface.js';

export type OrcamentoCreationAttributes = Optional<
  OrcamentoAttributes,
  | 'id'
  | 'descricao'
  | 'valor_total'
  | 'status'
  | 'versao'
  | 'orcamento_raiz_id'
  | 'aprovado_em'
  | 'created_at'
  | 'updated_at'
>;

export const Orcamento = sequelize.define<Model<OrcamentoAttributes, OrcamentoCreationAttributes>>(
  'Orcamento',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    cliente_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    nome_evento: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    valor_total: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM(...ORCAMENTO_STATUS_VALUES),
      allowNull: false,
      defaultValue: ORCAMENTO_STATUS.RASCUNHO,
    },
    versao: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    orcamento_raiz_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    aprovado_em: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'orcamentos',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
);
