import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { eventoBudgetController } from '../controllers/evento_budget_controller.js';

const centroCustoRoutes = Router();

centroCustoRoutes.use(authenticate);

centroCustoRoutes.get('/', authorize('eventos:read'), eventoBudgetController.listCentros);
centroCustoRoutes.post('/', authorize('eventos:write'), eventoBudgetController.createCentro);
centroCustoRoutes.get('/:id', authorize('eventos:read'), eventoBudgetController.getCentroById);
centroCustoRoutes.put('/:id', authorize('eventos:write'), eventoBudgetController.updateCentro);
centroCustoRoutes.delete('/:id', authorize('eventos:write'), eventoBudgetController.removeCentro);

const eventoBudgetRoutes = Router({ mergeParams: true });

eventoBudgetRoutes.use(authenticate);

eventoBudgetRoutes.get('/', authorize('eventos:read'), eventoBudgetController.getResumo);
eventoBudgetRoutes.get('/itens', authorize('eventos:read'), eventoBudgetController.listItens);
eventoBudgetRoutes.post('/itens', authorize('eventos:write'), eventoBudgetController.createItem);
eventoBudgetRoutes.get('/itens/:id', authorize('eventos:read'), eventoBudgetController.getItemById);
eventoBudgetRoutes.put('/itens/:id', authorize('eventos:write'), eventoBudgetController.updateItem);
eventoBudgetRoutes.delete('/itens/:id', authorize('eventos:write'), eventoBudgetController.removeItem);

export { centroCustoRoutes, eventoBudgetRoutes };
