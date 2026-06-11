import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { permissionController } from '../controllers/permission_controller.js';

const permissionRoutes = Router();

permissionRoutes.use(authenticate);

permissionRoutes.get('/', authorize('roles:read'), permissionController.list);
permissionRoutes.get('/:id', authorize('roles:read'), permissionController.getById);
permissionRoutes.post('/', authorize('roles:write'), permissionController.create);
permissionRoutes.put('/:id', authorize('roles:write'), permissionController.update);
permissionRoutes.delete('/:id', authorize('roles:write'), permissionController.remove);

export { permissionRoutes };
