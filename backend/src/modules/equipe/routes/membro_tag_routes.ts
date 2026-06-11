import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { membroTagController } from '../controllers/membro_tag_controller.js';

const membroTagRoutes = Router();

membroTagRoutes.use(authenticate);

membroTagRoutes.get('/', authorize('equipe:read'), membroTagController.list);
membroTagRoutes.post('/', authorize('equipe:write'), membroTagController.create);

export { membroTagRoutes };
