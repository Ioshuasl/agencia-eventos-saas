import { Router } from 'express';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { alertaOperacionalController } from '../controllers/alerta_operacional_controller.js';

const alertaOperacionalRoutes = Router();

alertaOperacionalRoutes.get(
  '/',
  authorize('notificacoes:read'),
  alertaOperacionalController.listar,
);

alertaOperacionalRoutes.post(
  '/executar',
  authorize('notificacoes:write'),
  alertaOperacionalController.executar,
);

export { alertaOperacionalRoutes };
