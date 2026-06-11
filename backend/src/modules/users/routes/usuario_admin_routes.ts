import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { usuarioAdminController } from '../controllers/usuario_admin_controller.js';

const usuarioAdminRoutes = Router();

usuarioAdminRoutes.use(authenticate);

usuarioAdminRoutes.get('/', authorize('users:read'), usuarioAdminController.list);
usuarioAdminRoutes.get('/:id', authorize('users:read'), usuarioAdminController.getById);
usuarioAdminRoutes.post('/', authorize('users:write'), usuarioAdminController.create);
usuarioAdminRoutes.put('/:id', authorize('users:write'), usuarioAdminController.update);
usuarioAdminRoutes.delete('/:id', authorize('users:write'), usuarioAdminController.remove);

export { usuarioAdminRoutes };
