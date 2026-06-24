import type { Request, Response, NextFunction } from 'express';
import { membroIdParamSchema } from '../schemas/membro_schema.js';
import { membroHistoricoService } from '../services/membro_historico_service.js';

export class MembroHistoricoController {
  get = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const historico = await membroHistoricoService.getConsolidado(id);
      res.status(200).json(historico);
    } catch (error) {
      next(error);
    }
  };
}

export const membroHistoricoController = new MembroHistoricoController();
