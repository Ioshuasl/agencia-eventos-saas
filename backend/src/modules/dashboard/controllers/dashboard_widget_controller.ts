import type { Request, Response, NextFunction } from 'express';

import { updateDashboardWidgetsSchema } from '../schemas/dashboard_widget_schema.js';
import { dashboardWidgetService } from '../services/dashboard_widget_service.js';

export class DashboardWidgetController {
  getWidgets = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const layout = await dashboardWidgetService.getLayout(req.user!.id);
      res.status(200).json(layout);
    } catch (error) {
      next(error);
    }
  };

  updateWidgets = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = updateDashboardWidgetsSchema.parse(req.body);
      const layout = await dashboardWidgetService.replaceLayout(req.user!.id, body.widgets);
      res.status(200).json(layout);
    } catch (error) {
      next(error);
    }
  };
}

export const dashboardWidgetController = new DashboardWidgetController();
