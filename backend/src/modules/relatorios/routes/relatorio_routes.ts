import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { relatorioController } from '../controllers/relatorio_controller.js';

const relatorioRoutes = Router();

relatorioRoutes.use(authenticate);

relatorioRoutes.get('/', authorize('relatorios:read'), relatorioController.query);

export { relatorioRoutes };
