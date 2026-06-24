import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { fornecedorController } from '../controllers/fornecedor_controller.js';
import { fornecedorHistoricoController } from '../controllers/fornecedor_historico_controller.js';
import { fornecedorAvaliacaoRoutes } from './fornecedor_avaliacao_routes.js';
import { fornecedorContatoRoutes } from './fornecedor_contato_routes.js';

const fornecedorRoutes = Router();

fornecedorRoutes.use(authenticate);

fornecedorRoutes.use('/:id/contatos', fornecedorContatoRoutes);
fornecedorRoutes.use('/:id/avaliacoes', fornecedorAvaliacaoRoutes);
fornecedorRoutes.get('/:id/historico', authorize('fornecedores:read'), fornecedorHistoricoController.get);

fornecedorRoutes.get('/', authorize('fornecedores:read'), fornecedorController.list);
fornecedorRoutes.get('/:id', authorize('fornecedores:read'), fornecedorController.getById);
fornecedorRoutes.post('/', authorize('fornecedores:write'), fornecedorController.create);
fornecedorRoutes.put('/:id', authorize('fornecedores:write'), fornecedorController.update);
fornecedorRoutes.delete('/:id', authorize('fornecedores:write'), fornecedorController.remove);

export { fornecedorRoutes };
