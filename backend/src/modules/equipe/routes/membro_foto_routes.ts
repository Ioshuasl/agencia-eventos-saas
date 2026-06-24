import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { upload } from '../../../shared/middlewares/upload_middleware.js';
import { membroFotoController } from '../controllers/membro_foto_controller.js';

const membroFotoRoutes = Router({ mergeParams: true });

membroFotoRoutes.use(authenticate);

membroFotoRoutes.get('/', authorize('equipe:read'), membroFotoController.list);
membroFotoRoutes.post(
  '/',
  authorize('equipe:write'),
  upload.single('foto'),
  membroFotoController.create,
);
membroFotoRoutes.delete('/:fotoId', authorize('equipe:write'), membroFotoController.remove);

export { membroFotoRoutes };
