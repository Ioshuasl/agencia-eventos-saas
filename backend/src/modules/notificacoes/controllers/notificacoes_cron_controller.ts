import type { NextFunction, Request, Response } from 'express';

import {
  executarNotificacoesCronManual,
  getNotificacoesCronStatus,
} from '../cron/notificacoes_cron.js';
import { executarNotificacoesCronSchema } from '../schemas/notificacoes_cron_schema.js';

export class NotificacoesCronController {
  status = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = getNotificacoesCronStatus();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  executar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = executarNotificacoesCronSchema.parse(req.body ?? {});
      const result = await executarNotificacoesCronManual(body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const notificacoesCronController = new NotificacoesCronController();
