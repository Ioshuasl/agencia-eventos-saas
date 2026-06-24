import type { NextFunction, Request, Response } from 'express';

import {
  executarAlertasFinanceirosSchema,
  listarAlertasFinanceirosQuerySchema,
} from '../schemas/alerta_financeiro_schema.js';
import { alertaFinanceiroService } from '../services/alerta_financeiro_service.js';

export class AlertaFinanceiroController {
  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listarAlertasFinanceirosQuerySchema.parse(req.query);
      const result = await alertaFinanceiroService.listPendencias(query.dias_antecedencia);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  executar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = executarAlertasFinanceirosSchema.parse(req.body ?? {});
      const result = await alertaFinanceiroService.executarAlertas(body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const alertaFinanceiroController = new AlertaFinanceiroController();
