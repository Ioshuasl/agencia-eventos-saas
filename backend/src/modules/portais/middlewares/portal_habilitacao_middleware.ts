import type { NextFunction, Request, Response } from 'express';
import { configuracoesPublic } from '../../configuracoes/configuracoes_public.js';
import { AppError } from '../../../shared/utils/app_error.js';

/** RF069b — bloqueia rotas `/portal/cliente/*` quando portal desabilitado em `empresa_config`. */
export async function requirePortalClienteHabilitado(
  _req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const flags = await configuracoesPublic.getPortalFlags();
    if (!flags.portal_cliente_habilitado) {
      next(new AppError(403, 'Portal do cliente desabilitado'));
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}

/** RF069b — bloqueia rotas `/portal/fornecedor/*` quando portal desabilitado em `empresa_config`. */
export async function requirePortalFornecedorHabilitado(
  _req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const flags = await configuracoesPublic.getPortalFlags();
    if (!flags.portal_fornecedor_habilitado) {
      next(new AppError(403, 'Portal do fornecedor desabilitado'));
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}
