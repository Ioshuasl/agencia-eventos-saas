import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../helpers/activity_log_helper.js';
import { loginSchema } from '../schemas/auth_schema.js';
import { authService } from '../services/auth_service.js';

export class AuthController {
  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = loginSchema.parse(req.body);
      const result = await authService.login(body.login, body.senha);
      logUserActivity(req, {
        userId: result.user.id,
        acao: ACTIVITY_ACAO.LOGIN,
        entidade: ACTIVITY_ENTIDADE.AUTH,
        metadata: { login: body.login },
      });
      res.status(200).json(result);    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
