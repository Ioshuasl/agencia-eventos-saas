import type { Request, Response, NextFunction } from 'express';
import { dashboardKpisQuerySchema } from '../schemas/dashboard_kpis_schema.js';
import { dashboardFinanceiroService } from '../services/dashboard_financeiro_service.js';
import { dashboardKpisService } from '../services/dashboard_kpis_service.js';
import { dashboardOperacionalService } from '../services/dashboard_operacional_service.js';

export class DashboardController {
  getOperacional = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const resumo = await dashboardOperacionalService.getResumo();
      res.status(200).json(resumo);
    } catch (error) {
      next(error);
    }
  };

  getFinanceiro = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const resumo = await dashboardFinanceiroService.getResumo();
      res.status(200).json(resumo);
    } catch (error) {
      next(error);
    }
  };

  getKpis = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = dashboardKpisQuerySchema.parse(req.query);
      const kpis = await dashboardKpisService.getKpis(query);
      res.status(200).json(kpis);
    } catch (error) {
      next(error);
    }
  };
}

export const dashboardController = new DashboardController();
