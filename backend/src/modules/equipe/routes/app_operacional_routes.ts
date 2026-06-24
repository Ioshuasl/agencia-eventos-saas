import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { appOperacionalController } from '../controllers/app_operacional_controller.js';

const appOperacionalRoutes = Router();

appOperacionalRoutes.use(authenticate);

appOperacionalRoutes.get(
  '/dashboard',
  authorize('equipe:read'),
  appOperacionalController.getDashboard,
);

export { appOperacionalRoutes };
