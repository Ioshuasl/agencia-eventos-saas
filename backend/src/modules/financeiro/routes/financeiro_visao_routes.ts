import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { financeiroVisaoController } from '../controllers/financeiro_visao_controller.js';

const financeiroVisaoRoutes = Router();

financeiroVisaoRoutes.use(authenticate);

financeiroVisaoRoutes.get(
  '/graficos',
  authorize('financeiro:read'),
  financeiroVisaoController.getGraficos,
);
financeiroVisaoRoutes.get(
  '/eventos/:id',
  authorize('financeiro:read'),
  financeiroVisaoController.getConsolidadoPorEvento,
);

export { financeiroVisaoRoutes };
