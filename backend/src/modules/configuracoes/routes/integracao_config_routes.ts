import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { integracaoConfigController } from '../controllers/integracao_config_controller.js';

const integracaoConfigRoutes = Router();

integracaoConfigRoutes.use(authenticate);

integracaoConfigRoutes.get(
  '/',
  authorize('configuracoes:read'),
  integracaoConfigController.list,
);

integracaoConfigRoutes.put(
  '/',
  authorize('configuracoes:write'),
  integracaoConfigController.upsertBatch,
);

export { integracaoConfigRoutes };
