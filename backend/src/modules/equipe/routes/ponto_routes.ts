import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { upload } from '../../../shared/middlewares/upload_middleware.js';
import { pontoController } from '../controllers/ponto_controller.js';

const pontoRoutes = Router();

pontoRoutes.use(authenticate);

pontoRoutes.get('/', authorize('equipe:read'), pontoController.list);
pontoRoutes.post(
  '/',
  authorize('equipe:write'),
  upload.single('foto'),
  pontoController.registrar,
);
pontoRoutes.get('/:id', authorize('equipe:read'), pontoController.getById);

export { pontoRoutes };
