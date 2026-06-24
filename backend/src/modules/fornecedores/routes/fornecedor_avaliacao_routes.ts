import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { fornecedorAvaliacaoController } from '../controllers/fornecedor_avaliacao_controller.js';

const fornecedorAvaliacaoRoutes = Router({ mergeParams: true });

fornecedorAvaliacaoRoutes.use(authenticate);

fornecedorAvaliacaoRoutes.get('/', authorize('fornecedores:read'), fornecedorAvaliacaoController.list);
fornecedorAvaliacaoRoutes.post(
  '/',
  authorize('fornecedores:write'),
  fornecedorAvaliacaoController.create,
);

export { fornecedorAvaliacaoRoutes };
