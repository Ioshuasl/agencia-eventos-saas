import { Router } from 'express';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { notificacoesCronController } from '../controllers/notificacoes_cron_controller.js';

const notificacoesCronRoutes = Router();

notificacoesCronRoutes.get(
  '/status',
  authorize('notificacoes:read'),
  notificacoesCronController.status,
);

notificacoesCronRoutes.post(
  '/executar',
  authorize('notificacoes:write'),
  notificacoesCronController.executar,
);

export { notificacoesCronRoutes };
