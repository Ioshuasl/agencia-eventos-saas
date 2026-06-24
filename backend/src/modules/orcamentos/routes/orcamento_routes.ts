import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { aprovarOrcamentoController } from '../controllers/aprovar_orcamento_controller.js';
import { orcamentoController } from '../controllers/orcamento_controller.js';
import { orcamentoItemRoutes } from './orcamento_item_routes.js';

const orcamentoRoutes = Router();

orcamentoRoutes.use(authenticate);

orcamentoRoutes.use('/:orcamentoId/itens', orcamentoItemRoutes);

orcamentoRoutes.post(
  '/:id/aprovar',
  authorize('orcamentos:aprovar'),
  aprovarOrcamentoController.aprovar,
);
orcamentoRoutes.post('/:id/versionar', authorize('orcamentos:write'), orcamentoController.versionar);
orcamentoRoutes.get('/:id/versoes', authorize('orcamentos:read'), orcamentoController.listVersoes);
orcamentoRoutes.get('/:id', authorize('orcamentos:read'), orcamentoController.getById);
orcamentoRoutes.get('/', authorize('orcamentos:read'), orcamentoController.list);
orcamentoRoutes.post('/', authorize('orcamentos:write'), orcamentoController.create);
orcamentoRoutes.put('/:id', authorize('orcamentos:write'), orcamentoController.update);
orcamentoRoutes.delete('/:id', authorize('orcamentos:write'), orcamentoController.remove);

export { orcamentoRoutes };
