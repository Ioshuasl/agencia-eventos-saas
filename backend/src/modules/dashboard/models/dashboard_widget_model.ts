import { DataTypes, Model, type Optional } from 'sequelize';

import sequelize from '../../../shared/config/database.js';
import { DASHBOARD_WIDGET_TIPO_VALUES } from '../enum/dashboard_widget_tipo_enum.js';
import type { DashboardWidgetAttributes } from '../interfaces/dashboard_widget_interface.js';

export type DashboardWidgetCreationAttributes = Optional<
  DashboardWidgetAttributes,
  'id' | 'config' | 'created_at' | 'updated_at'
>;

export const DashboardWidgetUsuario = sequelize.define<
  Model<DashboardWidgetAttributes, DashboardWidgetCreationAttributes>
>(
  'DashboardWidgetUsuario',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    widget_tipo: {
      type: DataTypes.ENUM(...DASHBOARD_WIDGET_TIPO_VALUES),
      allowNull: false,
    },
    posicao: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    visivel: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    config: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    tableName: 'dashboard_widgets_usuario',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'widget_tipo'],
        name: 'dashboard_widgets_usuario_user_id_widget_tipo_unique',
      },
    ],
  },
);
