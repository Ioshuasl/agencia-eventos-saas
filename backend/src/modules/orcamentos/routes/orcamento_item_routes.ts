import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { orcamentoItemController } from '../controllers/orcamento_item_controller.js';

const orcamentoItemRoutes = Router({ mergeParams: true });

orcamentoItemRoutes.use(authenticate);

orcamentoItemRoutes.get('/', authorize('orcamentos:read'), orcamentoItemController.list);
orcamentoItemRoutes.post('/', authorize('orcamentos:write'), orcamentoItemController.create);
orcamentoItemRoutes.get('/:id', authorize('orcamentos:read'), orcamentoItemController.getById);
orcamentoItemRoutes.put('/:id', authorize('orcamentos:write'), orcamentoItemController.update);
orcamentoItemRoutes.delete('/:id', authorize('orcamentos:write'), orcamentoItemController.remove);

export { orcamentoItemRoutes };
