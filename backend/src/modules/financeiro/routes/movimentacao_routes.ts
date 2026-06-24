import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { movimentacaoController } from '../controllers/movimentacao_controller.js';

const movimentacaoRoutes = Router();

movimentacaoRoutes.use(authenticate);

movimentacaoRoutes.get(
  '/',
  authorize('financeiro:read'),
  movimentacaoController.list,
);

export { movimentacaoRoutes };
