import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';

import { planoContasController } from '../controllers/plano_contas_controller.js';



const planoContasRoutes = Router();



planoContasRoutes.use(authenticate);



planoContasRoutes.get('/', authorize('financeiro:read'), planoContasController.list);

planoContasRoutes.post('/', authorize('financeiro:write'), planoContasController.create);

planoContasRoutes.get('/:id', authorize('financeiro:read'), planoContasController.getById);

planoContasRoutes.put('/:id', authorize('financeiro:write'), planoContasController.update);

planoContasRoutes.delete('/:id', authorize('financeiro:write'), planoContasController.remove);



export { planoContasRoutes };

