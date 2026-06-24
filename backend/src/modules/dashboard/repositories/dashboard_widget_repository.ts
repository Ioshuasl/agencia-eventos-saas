import type { Transaction } from 'sequelize';

import type {
  DashboardWidgetAttributes,
  DashboardWidgetResponse,
  UpsertDashboardWidgetInput,
} from '../interfaces/dashboard_widget_interface.js';
import { DashboardWidgetUsuario } from '../models/dashboard_widget_model.js';

function toAttributes(row: InstanceType<typeof DashboardWidgetUsuario>): DashboardWidgetAttributes {
  return row.get({ plain: true }) as DashboardWidgetAttributes;
}

function toResponse(row: DashboardWidgetAttributes): DashboardWidgetResponse {
  return {
    id: row.id,
    widget_tipo: row.widget_tipo,
    posicao: row.posicao,
    visivel: row.visivel,
    config: row.config,
  };
}

export class DashboardWidgetRepository {
  async findByUserId(userId: number): Promise<DashboardWidgetResponse[]> {
    const rows = await DashboardWidgetUsuario.findAll({
      where: { user_id: userId },
      order: [['posicao', 'ASC']],
    });

    return rows.map((row) => toResponse(toAttributes(row)));
  }

  async replaceByUserId(
    userId: number,
    widgets: UpsertDashboardWidgetInput[],
    transaction: Transaction,
  ): Promise<DashboardWidgetResponse[]> {
    await DashboardWidgetUsuario.destroy({
      where: { user_id: userId },
      transaction,
    });

    const created = await DashboardWidgetUsuario.bulkCreate(
      widgets.map((widget) => ({
        user_id: userId,
        widget_tipo: widget.widget_tipo,
        posicao: widget.posicao,
        visivel: widget.visivel,
        config: widget.config ?? null,
      })),
      { transaction, returning: true },
    );

    return created
      .map((row) => toResponse(toAttributes(row)))
      .sort((a, b) => a.posicao - b.posicao);
  }
}

export const dashboardWidgetRepository = new DashboardWidgetRepository();
