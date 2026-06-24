import { Router } from 'express';
import { portalClienteController } from '../controllers/portal_cliente_controller.js';
import { requirePortalClienteScope } from '../middlewares/portal_scope_middleware.js';

const portalClienteRoutes = Router();

portalClienteRoutes.use(requirePortalClienteScope);

portalClienteRoutes.get('/orcamentos', portalClienteController.listOrcamentos);
portalClienteRoutes.get('/eventos', portalClienteController.listEventos);
portalClienteRoutes.get('/parcelas', portalClienteController.listParcelas);

export { portalClienteRoutes };
