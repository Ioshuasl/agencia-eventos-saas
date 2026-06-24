import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { dashboardController } from '../controllers/dashboard_controller.js';
import { dashboardWidgetController } from '../controllers/dashboard_widget_controller.js';

const dashboardRoutes = Router();

dashboardRoutes.use(authenticate);

dashboardRoutes.get(
  '/operacional',
  authorize('dashboard:read'),
  dashboardController.getOperacional,
);

dashboardRoutes.get(
  '/financeiro',
  authorize('dashboard:read'),
  dashboardController.getFinanceiro,
);

dashboardRoutes.get('/kpis', authorize('dashboard:read'), dashboardController.getKpis);

dashboardRoutes.get(
  '/widgets',
  authorize('dashboard:read'),
  dashboardWidgetController.getWidgets,
);

dashboardRoutes.put(
  '/widgets',
  authorize('dashboard:write'),
  dashboardWidgetController.updateWidgets,
);

export { dashboardRoutes };
