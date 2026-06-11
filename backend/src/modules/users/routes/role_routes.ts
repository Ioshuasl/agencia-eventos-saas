import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { roleController } from '../controllers/role_controller.js';

const roleRoutes = Router();

roleRoutes.use(authenticate);

roleRoutes.get('/', authorize('roles:read'), roleController.list);
roleRoutes.get('/:id', authorize('roles:read'), roleController.getById);
roleRoutes.post('/', authorize('roles:write'), roleController.create);
roleRoutes.put('/:id/permissions', authorize('roles:write'), roleController.setPermissions);
roleRoutes.put('/:id', authorize('roles:write'), roleController.update);
roleRoutes.delete('/:id', authorize('roles:write'), roleController.remove);

export { roleRoutes };
