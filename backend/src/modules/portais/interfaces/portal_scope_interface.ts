import type { UserTipo } from '../../users/users_public.js';

/** Escopo resolvido para rotas `/api/portal/*` (RF081). */
export interface PortalScope {
  userId: number;
  userTipo: UserTipo;
  clienteId: number | null;
  fornecedorId: number | null;
}

export interface PortalScopeResponse {
  user_id: number;
  user_tipo: UserTipo;
  cliente_id: number | null;
  fornecedor_id: number | null;
}

export interface PortalClienteMeResponse {
  user_id: number;
  cliente_id: number;
}

export interface PortalFornecedorMeResponse {
  user_id: number;
  fornecedor_id: number;
}
