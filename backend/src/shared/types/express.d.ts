import type { AuthenticatedUser } from './auth_types.js';
import type { PortalScope } from '../../modules/portais/interfaces/portal_scope_interface.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      portalScope?: PortalScope;
    }
  }
}

export {};
