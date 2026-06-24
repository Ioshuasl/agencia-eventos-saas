import sequelize from '../../../shared/config/database.js';
import { DASHBOARD_WIDGET_TIPO_VALUES } from '../enum/dashboard_widget_tipo_enum.js';
import type {
  DashboardWidgetsLayoutResponse,
  UpsertDashboardWidgetInput,
} from '../interfaces/dashboard_widget_interface.js';
import { dashboardWidgetRepository } from '../repositories/dashboard_widget_repository.js';

function buildDefaultLayout(): DashboardWidgetsLayoutResponse {
  return {
    widgets: DASHBOARD_WIDGET_TIPO_VALUES.map((widget_tipo, index) => ({
      widget_tipo,
      posicao: index + 1,
      visivel: true,
      config: null,
    })),
  };
}

export class DashboardWidgetService {
  async getLayout(userId: number): Promise<DashboardWidgetsLayoutResponse> {
    const widgets = await dashboardWidgetRepository.findByUserId(userId);

    if (widgets.length === 0) {
      return buildDefaultLayout();
    }

    return { widgets };
  }

  async replaceLayout(
    userId: number,
    widgets: UpsertDashboardWidgetInput[],
  ): Promise<DashboardWidgetsLayoutResponse> {
    const saved = await sequelize.transaction((transaction) =>
      dashboardWidgetRepository.replaceByUserId(userId, widgets, transaction),
    );

    return { widgets: saved };
  }
}

export const dashboardWidgetService = new DashboardWidgetService();
