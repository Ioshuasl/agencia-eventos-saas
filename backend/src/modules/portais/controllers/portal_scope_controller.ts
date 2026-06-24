import type { Request, Response } from 'express';
import { AppError } from '../../../shared/utils/app_error.js';
import type {
  PortalClienteMeResponse,
  PortalFornecedorMeResponse,
  PortalScopeResponse,
} from '../interfaces/portal_scope_interface.js';

function getPortalScope(req: Request) {
  if (!req.portalScope) {
    throw new AppError(500, 'Escopo do portal não resolvido');
  }
  return req.portalScope;
}

export const portalScopeController = {
  getScope(req: Request, res: Response): void {
    const scope = getPortalScope(req);
    const body: PortalScopeResponse = {
      user_id: scope.userId,
      user_tipo: scope.userTipo,
      cliente_id: scope.clienteId,
      fornecedor_id: scope.fornecedorId,
    };
    res.json(body);
  },

  getClienteMe(req: Request, res: Response): void {
    const scope = getPortalScope(req);
    const body: PortalClienteMeResponse = {
      user_id: scope.userId,
      cliente_id: scope.clienteId!,
    };
    res.json(body);
  },

  getFornecedorMe(req: Request, res: Response): void {
    const scope = getPortalScope(req);
    const body: PortalFornecedorMeResponse = {
      user_id: scope.userId,
      fornecedor_id: scope.fornecedorId!,
    };
    res.json(body);
  },
};
