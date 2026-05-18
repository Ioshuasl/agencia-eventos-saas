import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/app_error.js';
import type { AuthenticatedUser, OppusJwtPayload } from '../types/auth_types.js';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, 'JWT_SECRET não configurado');
  }
  return secret;
}

/**
 * Valida Bearer JWT e anexa `req.user` (`id`, `tipo`, `permissions`).
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    next(new AppError(401, 'Token de autenticação não informado'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError(401, 'Token de autenticação não informado'));
    return;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as OppusJwtPayload;
    const user: AuthenticatedUser = {
      id: decoded.sub,
      tipo: decoded.tipo,
      permissions: decoded.permissions ?? [],
    };
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      next(new AppError(401, 'Token inválido ou expirado'));
      return;
    }
    next(error);
  }
}
