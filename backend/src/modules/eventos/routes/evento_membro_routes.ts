import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { eventoMembroController } from '../controllers/evento_membro_controller.js';

const eventoMembroRoutes = Router({ mergeParams: true });

eventoMembroRoutes.use(authenticate);

eventoMembroRoutes.get('/', authorize('eventos:read'), eventoMembroController.list);
eventoMembroRoutes.post('/', authorize('eventos:write'), eventoMembroController.create);
eventoMembroRoutes.get('/:id', authorize('eventos:read'), eventoMembroController.getById);
eventoMembroRoutes.put('/:id', authorize('eventos:write'), eventoMembroController.update);
eventoMembroRoutes.delete('/:id', authorize('eventos:write'), eventoMembroController.remove);

export { eventoMembroRoutes };
