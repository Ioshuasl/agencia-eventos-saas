import { Router } from 'express';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { alertaFinanceiroController } from '../controllers/alerta_financeiro_controller.js';

const alertaFinanceiroRoutes = Router();

alertaFinanceiroRoutes.get(
  '/',
  authorize('notificacoes:read'),
  alertaFinanceiroController.listar,
);

alertaFinanceiroRoutes.post(
  '/executar',
  authorize('notificacoes:write'),
  alertaFinanceiroController.executar,
);

export { alertaFinanceiroRoutes };
