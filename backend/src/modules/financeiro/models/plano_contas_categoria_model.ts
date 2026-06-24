import { DataTypes, Model, type Optional } from 'sequelize';

import sequelize from '../../../shared/config/database.js';

import { PLANO_CONTAS_TIPO_VALUES } from '../enum/index.js';

import type { PlanoContasCategoriaAttributes } from '../interfaces/plano_contas_interface.js';



export type PlanoContasCategoriaCreationAttributes = Optional<

  PlanoContasCategoriaAttributes,

  'id' | 'codigo' | 'pai_id' | 'ativo' | 'created_at' | 'updated_at'

>;



export const PlanoContasCategoria = sequelize.define<

  Model<PlanoContasCategoriaAttributes, PlanoContasCategoriaCreationAttributes>

>(

  'PlanoContasCategoria',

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

    tipo: {

      type: DataTypes.ENUM(...PLANO_CONTAS_TIPO_VALUES),

      allowNull: false,

    },

    codigo: {

      type: DataTypes.STRING(50),

      allowNull: true,

    },

    pai_id: {

      type: DataTypes.INTEGER,

      allowNull: true,

      references: { model: 'plano_contas_categorias', key: 'id' },

    },

    ativo: {

      type: DataTypes.BOOLEAN,

      allowNull: false,

      defaultValue: true,

    },

  },

  {

    tableName: 'plano_contas_categorias',

    underscored: true,

    timestamps: true,

    createdAt: 'created_at',

    updatedAt: 'updated_at',

  },

);

