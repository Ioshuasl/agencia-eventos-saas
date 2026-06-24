import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { pagamentoMembroController } from '../controllers/pagamento_membro_controller.js';

const pagamentoMembroRoutes = Router();

pagamentoMembroRoutes.use(authenticate);

pagamentoMembroRoutes.get('/', authorize('financeiro:read'), pagamentoMembroController.list);
pagamentoMembroRoutes.post('/', authorize('financeiro:write'), pagamentoMembroController.create);
pagamentoMembroRoutes.patch('/:id/pagar', authorize('financeiro:write'), pagamentoMembroController.pagar);
pagamentoMembroRoutes.get('/:id', authorize('financeiro:read'), pagamentoMembroController.getById);
pagamentoMembroRoutes.put('/:id', authorize('financeiro:write'), pagamentoMembroController.update);

export { pagamentoMembroRoutes };
