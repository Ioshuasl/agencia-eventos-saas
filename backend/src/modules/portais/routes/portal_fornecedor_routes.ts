import { Router } from 'express';
import { portalFornecedorController } from '../controllers/portal_fornecedor_controller.js';
import { requirePortalFornecedorScope } from '../middlewares/portal_scope_middleware.js';

const portalFornecedorRoutes = Router();

portalFornecedorRoutes.use(requirePortalFornecedorScope);

portalFornecedorRoutes.get('/eventos', portalFornecedorController.listEventos);
portalFornecedorRoutes.get('/eventos/:eventoId', portalFornecedorController.getEventoById);
portalFornecedorRoutes.get('/avaliacoes', portalFornecedorController.listAvaliacoes);

export { portalFornecedorRoutes };
