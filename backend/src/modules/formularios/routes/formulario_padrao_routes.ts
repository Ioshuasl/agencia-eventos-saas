import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { formularioPadraoController } from '../controllers/formulario_padrao_controller.js';

const formularioPadraoRoutes = Router();

formularioPadraoRoutes.use(authenticate);

formularioPadraoRoutes.get('/', authorize('formularios:read'), formularioPadraoController.list);
formularioPadraoRoutes.post(
  '/:tipo/personalizar',
  authorize('formularios:write'),
  formularioPadraoController.personalizar,
);

export { formularioPadraoRoutes };
