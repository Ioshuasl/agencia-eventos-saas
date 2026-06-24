import type { Request, Response, NextFunction } from 'express';
import { relatorioQuerySchema } from '../schemas/relatorio_schema.js';
import { relatorioQueryService } from '../services/relatorio_query_service.js';

export class RelatorioController {
  query = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = relatorioQuerySchema.parse(req.query);
      const result = await relatorioQueryService.query(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const relatorioController = new RelatorioController();
