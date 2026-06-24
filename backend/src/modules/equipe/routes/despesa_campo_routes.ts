import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { upload } from '../../../shared/middlewares/upload_middleware.js';
import { despesaCampoController } from '../controllers/despesa_campo_controller.js';

const despesaCampoRoutes = Router();

despesaCampoRoutes.use(authenticate);

despesaCampoRoutes.get('/', authorize('equipe:read'), despesaCampoController.list);
despesaCampoRoutes.post(
  '/',
  authorize('equipe:write'),
  upload.single('comprovante'),
  despesaCampoController.create,
);
despesaCampoRoutes.post(
  '/:id/comprovante',
  authorize('equipe:write'),
  upload.single('comprovante'),
  despesaCampoController.uploadComprovante,
);
despesaCampoRoutes.get('/:id', authorize('equipe:read'), despesaCampoController.getById);

export { despesaCampoRoutes };
