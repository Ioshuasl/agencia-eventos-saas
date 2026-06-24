import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { formVersionController } from '../controllers/form_version_controller.js';

const formVersionRoutes = Router({ mergeParams: true });

formVersionRoutes.use(authenticate);

formVersionRoutes.get('/', authorize('formularios:read'), formVersionController.list);
formVersionRoutes.post('/', authorize('formularios:write'), formVersionController.create);
formVersionRoutes.get('/:id', authorize('formularios:read'), formVersionController.getById);
formVersionRoutes.put('/:id', authorize('formularios:write'), formVersionController.update);
formVersionRoutes.post('/:id/publicar', authorize('formularios:write'), formVersionController.publicar);
formVersionRoutes.delete('/:id', authorize('formularios:write'), formVersionController.remove);

export { formVersionRoutes };
