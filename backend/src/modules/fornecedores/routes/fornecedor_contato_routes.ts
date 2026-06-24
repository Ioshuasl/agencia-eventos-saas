import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { fornecedorContatoController } from '../controllers/fornecedor_contato_controller.js';

const fornecedorContatoRoutes = Router({ mergeParams: true });

fornecedorContatoRoutes.use(authenticate);

fornecedorContatoRoutes.get('/', authorize('fornecedores:read'), fornecedorContatoController.list);
fornecedorContatoRoutes.post('/', authorize('fornecedores:write'), fornecedorContatoController.create);
fornecedorContatoRoutes.get(
  '/:contatoId',
  authorize('fornecedores:read'),
  fornecedorContatoController.getById,
);
fornecedorContatoRoutes.put(
  '/:contatoId',
  authorize('fornecedores:write'),
  fornecedorContatoController.update,
);
fornecedorContatoRoutes.delete(
  '/:contatoId',
  authorize('fornecedores:write'),
  fornecedorContatoController.remove,
);

export { fornecedorContatoRoutes };
