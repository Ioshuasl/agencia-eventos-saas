import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { clienteController } from '../controllers/cliente_controller.js';
import { clienteHistoricoController } from '../controllers/cliente_historico_controller.js';
import { clienteRepresentanteRoutes } from './cliente_representante_routes.js';

const clienteRoutes = Router();

clienteRoutes.use(authenticate);

clienteRoutes.use('/:clienteId/representantes', clienteRepresentanteRoutes);

clienteRoutes.get('/', authorize('clientes:read'), clienteController.list);
clienteRoutes.get('/:id/historico', authorize('clientes:read'), clienteHistoricoController.get);
clienteRoutes.get('/:id', authorize('clientes:read'), clienteController.getById);
clienteRoutes.post('/', authorize('clientes:write'), clienteController.create);
clienteRoutes.put('/:id', authorize('clientes:write'), clienteController.update);
clienteRoutes.delete('/:id', authorize('clientes:write'), clienteController.remove);

export { clienteRoutes };
