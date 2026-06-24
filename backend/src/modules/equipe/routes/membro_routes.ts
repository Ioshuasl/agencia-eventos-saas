import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { membroController } from '../controllers/membro_controller.js';
import { membroHistoricoController } from '../controllers/membro_historico_controller.js';
import { membroFotoRoutes } from './membro_foto_routes.js';

const membroRoutes = Router();

membroRoutes.use(authenticate);

membroRoutes.get('/', authorize('equipe:read'), membroController.list);
membroRoutes.post('/', authorize('equipe:write'), membroController.create);
membroRoutes.patch('/:id/inativar', authorize('equipe:write'), membroController.inativar);
membroRoutes.get('/:id/tags', authorize('equipe:read'), membroController.getTags);
membroRoutes.put('/:id/tags', authorize('equipe:write'), membroController.setTags);
membroRoutes.get('/:id/agenda', authorize('equipe:read'), membroController.getAgenda);
membroRoutes.get('/:id/historico', authorize('equipe:read'), membroHistoricoController.get);
membroRoutes.use('/:membroId/fotos', membroFotoRoutes);
membroRoutes.get('/:id', authorize('equipe:read'), membroController.getById);
membroRoutes.put('/:id', authorize('equipe:write'), membroController.update);

export { membroRoutes };
