import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { diariaController } from '../controllers/diaria_controller.js';
import { pontoController } from '../controllers/ponto_controller.js';

const diariaRoutes = Router();

diariaRoutes.use(authenticate);

diariaRoutes.get('/', authorize('equipe:read'), diariaController.list);
diariaRoutes.post('/', authorize('equipe:write'), diariaController.create);
diariaRoutes.get('/:id/pontos', authorize('equipe:read'), pontoController.listByDiaria);
diariaRoutes.get('/:id', authorize('equipe:read'), diariaController.getById);
diariaRoutes.put('/:id', authorize('equipe:write'), diariaController.update);
diariaRoutes.delete('/:id', authorize('equipe:write'), diariaController.remove);

export { diariaRoutes };
