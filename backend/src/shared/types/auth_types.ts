import type { UserTipo } from '../../modules/users/users_public.js';

/** Payload assinado no JWT (emitido por `auth_service` em USR-01). */
export interface OppusJwtPayload {
  sub: number;
  tipo: UserTipo;
  permissions?: string[];
}

/** Usuário autenticado anexado em `req.user` após `authenticate`. */
export interface AuthenticatedUser {
  id: number;
  tipo: UserTipo;
  permissions: string[];
}
