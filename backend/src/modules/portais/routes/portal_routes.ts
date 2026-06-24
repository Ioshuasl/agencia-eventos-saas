import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { portalScopeController } from '../controllers/portal_scope_controller.js';
import {
  requirePortalClienteHabilitado,
  requirePortalFornecedorHabilitado,
} from '../middlewares/portal_habilitacao_middleware.js';
import {
  portalScopeMiddleware,
  requirePortalClienteScope,
  requirePortalFornecedorScope,
} from '../middlewares/portal_scope_middleware.js';
import { portalClienteRoutes } from './portal_cliente_routes.js';
import { portalFornecedorRoutes } from './portal_fornecedor_routes.js';

const portalRoutes = Router();

portalRoutes.use(authenticate);
portalRoutes.use(portalScopeMiddleware);

portalRoutes.get('/scope', portalScopeController.getScope);
portalRoutes.get(
  '/cliente/me',
  requirePortalClienteHabilitado,
  requirePortalClienteScope,
  portalScopeController.getClienteMe,
);
portalRoutes.use('/cliente', requirePortalClienteHabilitado, portalClienteRoutes);
portalRoutes.get(
  '/fornecedor/me',
  requirePortalFornecedorHabilitado,
  requirePortalFornecedorScope,
  portalScopeController.getFornecedorMe,
);
portalRoutes.use('/fornecedor', requirePortalFornecedorHabilitado, portalFornecedorRoutes);

export { portalRoutes };
