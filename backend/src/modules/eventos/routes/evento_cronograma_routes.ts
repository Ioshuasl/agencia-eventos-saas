import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { eventoCronogramaController } from '../controllers/evento_cronograma_controller.js';

const eventoCronogramaRoutes = Router({ mergeParams: true });

eventoCronogramaRoutes.use(authenticate);

eventoCronogramaRoutes.get('/', authorize('eventos:read'), eventoCronogramaController.list);
eventoCronogramaRoutes.post('/', authorize('eventos:write'), eventoCronogramaController.create);
eventoCronogramaRoutes.get('/:id', authorize('eventos:read'), eventoCronogramaController.getById);
eventoCronogramaRoutes.put('/:id', authorize('eventos:write'), eventoCronogramaController.update);
eventoCronogramaRoutes.delete('/:id', authorize('eventos:write'), eventoCronogramaController.remove);

export { eventoCronogramaRoutes };
