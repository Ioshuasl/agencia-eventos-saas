import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { formResponseController } from '../controllers/form_response_controller.js';
import { formResponseQueryController } from '../controllers/form_response_query_controller.js';

const formResponseRoutes = Router();

formResponseRoutes.use(authenticate);

formResponseRoutes.get('/', authorize('formularios:read'), formResponseQueryController.list);
formResponseRoutes.get(
  '/por-diaria',
  authorize('formularios:read'),
  formResponseQueryController.listGroupedByDiaria,
);
formResponseRoutes.post('/', authorize('formularios:write'), formResponseController.submit);
formResponseRoutes.put('/:id', authorize('formularios:write'), formResponseController.update);
formResponseRoutes.get('/:id', authorize('formularios:read'), formResponseQueryController.getById);

export { formResponseRoutes };
