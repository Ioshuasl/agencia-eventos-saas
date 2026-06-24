import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { upload } from '../../../shared/middlewares/upload_middleware.js';
import { eventoNotaFiscalController } from '../controllers/evento_nota_fiscal_controller.js';

const eventoNotaFiscalRoutes = Router({ mergeParams: true });

eventoNotaFiscalRoutes.use(authenticate);

eventoNotaFiscalRoutes.get('/', authorize('eventos:read'), eventoNotaFiscalController.list);
eventoNotaFiscalRoutes.post('/', authorize('eventos:write'), eventoNotaFiscalController.create);
eventoNotaFiscalRoutes.post(
  '/:id/arquivo',
  authorize('eventos:write'),
  upload.single('arquivo'),
  eventoNotaFiscalController.uploadArquivo,
);
eventoNotaFiscalRoutes.get('/:id', authorize('eventos:read'), eventoNotaFiscalController.getById);
eventoNotaFiscalRoutes.put('/:id', authorize('eventos:write'), eventoNotaFiscalController.update);
eventoNotaFiscalRoutes.delete('/:id', authorize('eventos:write'), eventoNotaFiscalController.remove);

export { eventoNotaFiscalRoutes };
