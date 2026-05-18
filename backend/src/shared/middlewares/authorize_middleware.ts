import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/app_error.js';

/**
 * Exige que o usuário autenticado possua todas as permissions informadas.
 */
export function authorize(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Não autenticado'));
      return;
    }

    const missing = requiredPermissions.filter((p) => !req.user!.permissions.includes(p));
    if (missing.length > 0) {
      next(new AppError(403, 'Sem permissão para esta ação'));
      return;
    }

    next();
  };
}
