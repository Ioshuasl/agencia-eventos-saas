import { DataTypes, Model, type Optional } from 'sequelize';

import sequelize from '../../../shared/config/database.js';

import { NOTA_FISCAL_STATUS, NOTA_FISCAL_STATUS_VALUES, NOTA_FISCAL_TIPO_VALUES } from '../enum/index.js';

import type { NotaFiscalAttributes } from '../interfaces/nota_fiscal_interface.js';



export type NotaFiscalCreationAttributes = Optional<

  NotaFiscalAttributes,

  'id' | 'evento_id' | 'serie' | 'status' | 'arquivo_url' | 'created_at' | 'updated_at'

>;



export const NotaFiscal = sequelize.define<Model<NotaFiscalAttributes, NotaFiscalCreationAttributes>>(

  'NotaFiscal',

  {

    id: {

      type: DataTypes.INTEGER,

      autoIncrement: true,

      primaryKey: true,

    },

    evento_id: {

      type: DataTypes.INTEGER,

      allowNull: true,

      references: { model: 'eventos', key: 'id' },

    },

    tipo: {

      type: DataTypes.ENUM(...NOTA_FISCAL_TIPO_VALUES),

      allowNull: false,

    },

    numero: {

      type: DataTypes.STRING(50),

      allowNull: false,

    },

    serie: {

      type: DataTypes.STRING(20),

      allowNull: true,

    },

    valor: {

      type: DataTypes.DECIMAL(12, 2),

      allowNull: false,

    },

    emitida_em: {

      type: DataTypes.DATE,

      allowNull: false,

    },

    status: {

      type: DataTypes.ENUM(...NOTA_FISCAL_STATUS_VALUES),

      allowNull: false,

      defaultValue: NOTA_FISCAL_STATUS.PENDENTE,

    },

    arquivo_url: {

      type: DataTypes.STRING(2048),

      allowNull: true,

    },

  },

  {

    tableName: 'notas_fiscais',

    underscored: true,

    timestamps: true,

    createdAt: 'created_at',

    updatedAt: 'updated_at',

  },

);

