import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { gestaoAutocadastroController } from '../controllers/gestao_autocadastro_controller.js';

const gestaoAutocadastroRoutes = Router();

gestaoAutocadastroRoutes.use(authenticate);

gestaoAutocadastroRoutes.get('/', authorize('autocadastros:read'), gestaoAutocadastroController.list);
gestaoAutocadastroRoutes.patch(
  '/:perfil/:id/aprovar',
  authorize('autocadastros:write'),
  gestaoAutocadastroController.aprovar,
);
gestaoAutocadastroRoutes.patch(
  '/:perfil/:id/rejeitar',
  authorize('autocadastros:write'),
  gestaoAutocadastroController.rejeitar,
);

export { gestaoAutocadastroRoutes };
