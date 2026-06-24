import { DataTypes, Model, type Optional } from 'sequelize';

import sequelize from '../../../shared/config/database.js';

import type { ChecklistItemAttributes } from '../interfaces/checklist_item_interface.js';



export type ChecklistItemCreationAttributes = Optional<

  ChecklistItemAttributes,

  'id' | 'concluido' | 'concluido_por' | 'concluido_em' | 'created_at' | 'updated_at'

>;



export const ChecklistItem = sequelize.define<

  Model<ChecklistItemAttributes, ChecklistItemCreationAttributes>

>(

  'ChecklistItem',

  {

    id: {

      type: DataTypes.INTEGER,

      autoIncrement: true,

      primaryKey: true,

    },

    checklist_id: {

      type: DataTypes.INTEGER,

      allowNull: false,

    },

    descricao: {

      type: DataTypes.TEXT,

      allowNull: false,

    },

    concluido: {

      type: DataTypes.BOOLEAN,

      allowNull: false,

      defaultValue: false,

    },

    concluido_por: {

      type: DataTypes.INTEGER,

      allowNull: true,

    },

    concluido_em: {

      type: DataTypes.DATE,

      allowNull: true,

    },

  },

  {

    tableName: 'checklist_items',

    underscored: true,

    timestamps: true,

    createdAt: 'created_at',

    updatedAt: 'updated_at',

  },

);


