import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { eventoController } from '../controllers/evento_controller.js';
import { eventoCronogramaRoutes } from './evento_cronograma_routes.js';
import { eventoBudgetRoutes } from './evento_budget_routes.js';

const eventoRoutes = Router();

eventoRoutes.use(authenticate);

eventoRoutes.get('/', authorize('eventos:read'), eventoController.list);
eventoRoutes.post('/', authorize('eventos:write'), eventoController.create);
eventoRoutes.use('/:eventoId/cronograma', eventoCronogramaRoutes);
eventoRoutes.use('/:eventoId/budget', eventoBudgetRoutes);
eventoRoutes.get('/:id', authorize('eventos:read'), eventoController.getById);
eventoRoutes.patch('/:id/cancelar', authorize('eventos:write'), eventoController.cancelar);
eventoRoutes.put('/:id', authorize('eventos:write'), eventoController.update);
eventoRoutes.delete('/:id', authorize('eventos:write'), eventoController.remove);

export { eventoRoutes };
