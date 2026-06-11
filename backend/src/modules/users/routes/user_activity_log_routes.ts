import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { userActivityLogController } from '../controllers/user_activity_log_controller.js';

const userActivityLogRoutes = Router();

userActivityLogRoutes.use(authenticate);

userActivityLogRoutes.get('/', authorize('users:read'), userActivityLogController.list);
userActivityLogRoutes.get('/:id', authorize('users:read'), userActivityLogController.getById);

export { userActivityLogRoutes };
