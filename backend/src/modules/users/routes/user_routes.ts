import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { userController } from '../controllers/user_controller.js';

const userRoutes = Router();

userRoutes.use(authenticate);

userRoutes.get('/', authorize('users:read'), userController.list);
userRoutes.get('/me', userController.me);
userRoutes.get('/:id/roles', authorize('roles:read'), userController.getRoles);
userRoutes.put('/:id/roles', authorize('roles:write'), userController.setRoles);
userRoutes.get('/:id', authorize('users:read'), userController.getById);
userRoutes.post('/', authorize('users:write'), userController.create);
userRoutes.put('/:id', authorize('users:write'), userController.update);
userRoutes.delete('/:id', authorize('users:write'), userController.deactivate);

export { userRoutes };
