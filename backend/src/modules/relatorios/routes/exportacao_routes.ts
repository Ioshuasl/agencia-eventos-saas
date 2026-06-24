import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { exportacaoController } from '../controllers/exportacao_controller.js';

const exportacaoRoutes = Router();

exportacaoRoutes.use(authenticate);

exportacaoRoutes.get(
  '/export',
  authorize('relatorios:read'),
  exportacaoController.export,
);

export { exportacaoRoutes };
