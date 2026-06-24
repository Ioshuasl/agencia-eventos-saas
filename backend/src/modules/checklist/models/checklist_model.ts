import { DataTypes, Model, type Optional } from 'sequelize';

import sequelize from '../../../shared/config/database.js';

import type { ChecklistAttributes } from '../interfaces/checklist_interface.js';



export type ChecklistCreationAttributes = Optional<

  ChecklistAttributes,

  'id' | 'created_at' | 'updated_at'

>;



export const Checklist = sequelize.define<Model<ChecklistAttributes, ChecklistCreationAttributes>>(

  'Checklist',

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

    nome: {

      type: DataTypes.STRING(255),

      allowNull: false,

    },

  },

  {

    tableName: 'checklists',

    underscored: true,

    timestamps: true,

    createdAt: 'created_at',

    updatedAt: 'updated_at',

  },

);


