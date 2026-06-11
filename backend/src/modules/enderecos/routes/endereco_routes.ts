import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { enderecoController } from '../controllers/endereco_controller.js';

const enderecoRoutes = Router();

enderecoRoutes.use(authenticate);

enderecoRoutes.post('/', authorize('enderecos:write'), enderecoController.create);
enderecoRoutes.get('/:id', authorize('enderecos:read'), enderecoController.getById);
enderecoRoutes.put('/:id', authorize('enderecos:write'), enderecoController.update);
enderecoRoutes.delete('/:id', authorize('enderecos:write'), enderecoController.remove);

export { enderecoRoutes };
