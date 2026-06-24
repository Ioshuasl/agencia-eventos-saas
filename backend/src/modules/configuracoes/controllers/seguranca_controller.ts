import type { Request, Response, NextFunction } from 'express';
import { getSegurancaPainelQuerySchema } from '../schemas/seguranca_schema.js';
import { segurancaService } from '../services/seguranca_service.js';

export class SegurancaController {
  getPainel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = getSegurancaPainelQuerySchema.parse(req.query);
      const painel = await segurancaService.getPainel(query);
      res.status(200).json(painel);
    } catch (error) {
      next(error);
    }
  };
}

export const segurancaController = new SegurancaController();
