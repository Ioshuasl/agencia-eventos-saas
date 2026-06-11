import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { fornecedorController } from '../controllers/fornecedor_controller.js';

const fornecedorRoutes = Router();

fornecedorRoutes.use(authenticate);

fornecedorRoutes.get('/', authorize('fornecedores:read'), fornecedorController.list);
fornecedorRoutes.get('/:id', authorize('fornecedores:read'), fornecedorController.getById);
fornecedorRoutes.post('/', authorize('fornecedores:write'), fornecedorController.create);
fornecedorRoutes.put('/:id', authorize('fornecedores:write'), fornecedorController.update);
fornecedorRoutes.delete('/:id', authorize('fornecedores:write'), fornecedorController.remove);

export { fornecedorRoutes };
