import type { Request, Response, NextFunction } from 'express';
import {
  financeiroEventoIdParamSchema,
  financeiroGraficosQuerySchema,
} from '../schemas/financeiro_visao_schema.js';
import { financeiroEventoService } from '../services/financeiro_evento_service.js';
import { financeiroGraficoService } from '../services/financeiro_grafico_service.js';

export class FinanceiroVisaoController {
  getConsolidadoPorEvento = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = financeiroEventoIdParamSchema.parse(req.params);
      const consolidado = await financeiroEventoService.getConsolidadoPorEvento(id);
      res.status(200).json(consolidado);
    } catch (error) {
      next(error);
    }
  };

  getGraficos = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = financeiroGraficosQuerySchema.parse(req.query);
      const graficos = await financeiroGraficoService.getGraficos(query);
      res.status(200).json(graficos);
    } catch (error) {
      next(error);
    }
  };
}

export const financeiroVisaoController = new FinanceiroVisaoController();
