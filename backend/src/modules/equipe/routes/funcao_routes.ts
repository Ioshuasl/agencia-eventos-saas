import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { funcaoController } from '../controllers/funcao_controller.js';

const funcaoRoutes = Router();

funcaoRoutes.use(authenticate);

funcaoRoutes.get('/', authorize('equipe:read'), funcaoController.list);
funcaoRoutes.get('/:id', authorize('equipe:read'), funcaoController.getById);
funcaoRoutes.post('/', authorize('equipe:write'), funcaoController.create);
funcaoRoutes.put('/:id', authorize('equipe:write'), funcaoController.update);
funcaoRoutes.delete('/:id', authorize('equipe:write'), funcaoController.remove);

export { funcaoRoutes };
