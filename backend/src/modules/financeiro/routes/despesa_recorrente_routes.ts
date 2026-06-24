import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { despesaRecorrenteController } from '../controllers/despesa_recorrente_controller.js';

const despesaRecorrenteRoutes = Router();

despesaRecorrenteRoutes.use(authenticate);

despesaRecorrenteRoutes.get(
  '/',
  authorize('financeiro:read'),
  despesaRecorrenteController.list,
);
despesaRecorrenteRoutes.post(
  '/',
  authorize('financeiro:write'),
  despesaRecorrenteController.create,
);
despesaRecorrenteRoutes.get(
  '/:id',
  authorize('financeiro:read'),
  despesaRecorrenteController.getById,
);
despesaRecorrenteRoutes.put(
  '/:id',
  authorize('financeiro:write'),
  despesaRecorrenteController.update,
);
despesaRecorrenteRoutes.delete(
  '/:id',
  authorize('financeiro:write'),
  despesaRecorrenteController.remove,
);

export { despesaRecorrenteRoutes };
