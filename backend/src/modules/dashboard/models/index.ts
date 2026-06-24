import { User } from '../../users/models/user_model.js';
import { DashboardWidgetUsuario } from './dashboard_widget_model.js';

export function associateDashboardModels(): void {
  User.hasMany(DashboardWidgetUsuario, {
    foreignKey: 'user_id',
    as: 'dashboard_widgets',
    onDelete: 'CASCADE',
  });
  DashboardWidgetUsuario.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user',
  });
}

associateDashboardModels();

export { DashboardWidgetUsuario };
