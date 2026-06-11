import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { cargoController } from '../controllers/cargo_controller.js';

const cargoRoutes = Router();

cargoRoutes.use(authenticate);

cargoRoutes.get('/', authorize('users:read'), cargoController.list);
cargoRoutes.get('/:id', authorize('users:read'), cargoController.getById);
cargoRoutes.post('/', authorize('users:write'), cargoController.create);
cargoRoutes.put('/:id', authorize('users:write'), cargoController.update);
cargoRoutes.delete('/:id', authorize('users:write'), cargoController.remove);

export { cargoRoutes };
