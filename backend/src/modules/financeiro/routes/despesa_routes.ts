import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { upload } from '../../../shared/middlewares/upload_middleware.js';
import { despesaController } from '../controllers/despesa_controller.js';

const despesaRoutes = Router();

despesaRoutes.use(authenticate);

despesaRoutes.get('/', authorize('financeiro:read'), despesaController.list);
despesaRoutes.post('/', authorize('financeiro:write'), despesaController.create);
despesaRoutes.post(
  '/:id/comprovante',
  authorize('financeiro:write'),
  upload.single('comprovante'),
  despesaController.uploadComprovante,
);
despesaRoutes.patch('/:id/cancelar', authorize('financeiro:write'), despesaController.cancelar);
despesaRoutes.patch('/:id/pagar', authorize('financeiro:write'), despesaController.pagar);
despesaRoutes.get('/:id', authorize('financeiro:read'), despesaController.getById);
despesaRoutes.put('/:id', authorize('financeiro:write'), despesaController.update);

export { despesaRoutes };
