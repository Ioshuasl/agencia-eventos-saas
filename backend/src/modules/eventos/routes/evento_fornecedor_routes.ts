import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { eventoFornecedorController } from '../controllers/evento_fornecedor_controller.js';

const eventoFornecedorRoutes = Router({ mergeParams: true });

eventoFornecedorRoutes.use(authenticate);

eventoFornecedorRoutes.get('/', authorize('eventos:read'), eventoFornecedorController.list);
eventoFornecedorRoutes.post('/', authorize('eventos:write'), eventoFornecedorController.create);
eventoFornecedorRoutes.get('/:id', authorize('eventos:read'), eventoFornecedorController.getById);
eventoFornecedorRoutes.put('/:id', authorize('eventos:write'), eventoFornecedorController.update);
eventoFornecedorRoutes.delete('/:id', authorize('eventos:write'), eventoFornecedorController.remove);

export { eventoFornecedorRoutes };
