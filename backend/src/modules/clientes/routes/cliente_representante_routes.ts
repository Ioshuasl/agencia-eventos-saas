import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { clienteRepresentanteController } from '../controllers/cliente_representante_controller.js';

const clienteRepresentanteRoutes = Router({ mergeParams: true });

clienteRepresentanteRoutes.use(authenticate);

clienteRepresentanteRoutes.get('/', authorize('clientes:read'), clienteRepresentanteController.list);
clienteRepresentanteRoutes.post('/', authorize('clientes:write'), clienteRepresentanteController.create);
clienteRepresentanteRoutes.get('/:id', authorize('clientes:read'), clienteRepresentanteController.getById);
clienteRepresentanteRoutes.put('/:id', authorize('clientes:write'), clienteRepresentanteController.update);
clienteRepresentanteRoutes.delete('/:id', authorize('clientes:write'), clienteRepresentanteController.remove);

export { clienteRepresentanteRoutes };
