export type {
  PortalScope,
  PortalScopeResponse,
  PortalClienteMeResponse,
  PortalFornecedorMeResponse,
} from './interfaces/portal_scope_interface.js';

export {
  portalScopeMiddleware,
  requirePortalClienteScope,
  requirePortalFornecedorScope,
} from './middlewares/portal_scope_middleware.js';
