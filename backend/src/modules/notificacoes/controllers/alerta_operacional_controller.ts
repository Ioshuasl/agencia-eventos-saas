import type { NextFunction, Request, Response } from 'express';

import { executarAlertasOperacionaisSchema } from '../schemas/alerta_operacional_schema.js';
import { alertaOperacionalService } from '../services/alerta_operacional_service.js';

export class AlertaOperacionalController {
  listar = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await alertaOperacionalService.listPendencias();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  executar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = executarAlertasOperacionaisSchema.parse(req.body ?? {});
      const result = await alertaOperacionalService.executarAlertas(body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const alertaOperacionalController = new AlertaOperacionalController();
