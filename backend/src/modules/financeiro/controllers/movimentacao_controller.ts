import type { Request, Response, NextFunction } from 'express';
import { listMovimentacoesQuerySchema } from '../schemas/movimentacao_schema.js';
import { movimentacaoQueryService } from '../services/movimentacao_query_service.js';

export class MovimentacaoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listMovimentacoesQuerySchema.parse(req.query);
      const result = await movimentacaoQueryService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const movimentacaoController = new MovimentacaoController();
