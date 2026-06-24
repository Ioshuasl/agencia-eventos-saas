import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../../shared/utils/app_error.js';
import { clientesPublic } from '../../clientes/clientes_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import { USER_TIPO, usersPublic } from '../../users/users_public.js';
import type { PortalScope } from '../interfaces/portal_scope_interface.js';

/**
 * Resolve escopo de portal (cliente_id / fornecedor_id) e valida RF082 (user.ativo + perfil.ativo).
 * Rejeita ADMIN/MEMBRO com 403.
 */
export async function portalScopeMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError(401, 'Não autenticado'));
      return;
    }

    const { id: userId, tipo: userTipo } = req.user;

    if (userTipo === USER_TIPO.ADMIN || userTipo === USER_TIPO.MEMBRO) {
      next(new AppError(403, 'Acesso restrito ao portal do cliente ou fornecedor'));
      return;
    }

    const user = await usersPublic.findById(userId);
    if (!user.ativo) {
      next(new AppError(403, 'Usuário inativo'));
      return;
    }

    let clienteId: number | null = null;
    let fornecedorId: number | null = null;

    if (userTipo === USER_TIPO.CLIENTE) {
      const cliente = await clientesPublic.findByUserId(userId);
      if (cliente) {
        if (!cliente.ativo) {
          next(new AppError(403, 'Perfil de cliente inativo'));
          return;
        }
        clienteId = cliente.id;
      } else {
        const representante = await clientesPublic.findRepresentanteByUserId(userId);
        if (!representante) {
          next(new AppError(403, 'Perfil de cliente não vinculado'));
          return;
        }
        if (!representante.ativo) {
          next(new AppError(403, 'Perfil de representante inativo'));
          return;
        }
        const clientePj = await clientesPublic.findById(representante.cliente_id);
        if (!clientePj.ativo) {
          next(new AppError(403, 'Perfil de cliente inativo'));
          return;
        }
        clienteId = representante.cliente_id;
      }
    } else if (userTipo === USER_TIPO.FORNECEDOR) {
      const fornecedor = await fornecedoresPublic.findByUserId(userId);
      if (!fornecedor) {
        next(new AppError(403, 'Perfil de fornecedor não vinculado'));
        return;
      }
      if (!fornecedor.ativo) {
        next(new AppError(403, 'Perfil de fornecedor inativo'));
        return;
      }
      fornecedorId = fornecedor.id;
    } else {
      next(new AppError(403, 'Tipo de usuário não permitido no portal'));
      return;
    }

    const scope: PortalScope = {
      userId,
      userTipo,
      clienteId,
      fornecedorId,
    };
    req.portalScope = scope;
    next();
  } catch (error) {
    next(error);
  }
}

/** Exige escopo CLIENTE — nega acesso cruzado em rotas `/portal/cliente/*`. */
export function requirePortalClienteScope(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (
    !req.portalScope ||
    req.portalScope.userTipo !== USER_TIPO.CLIENTE ||
    req.portalScope.clienteId == null
  ) {
    next(new AppError(403, 'Acesso restrito ao portal do cliente'));
    return;
  }
  next();
}

/** Exige escopo FORNECEDOR — nega acesso cruzado em rotas `/portal/fornecedor/*`. */
export function requirePortalFornecedorScope(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (
    !req.portalScope ||
    req.portalScope.userTipo !== USER_TIPO.FORNECEDOR ||
    req.portalScope.fornecedorId == null
  ) {
    next(new AppError(403, 'Acesso restrito ao portal do fornecedor'));
    return;
  }
  next();
}
