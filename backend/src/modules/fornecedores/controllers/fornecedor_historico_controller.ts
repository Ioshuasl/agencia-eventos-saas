import type { Request, Response, NextFunction } from 'express';
import { fornecedorAvaliacaoFornecedorIdParamSchema } from '../schemas/fornecedor_avaliacao_schema.js';
import { fornecedorAvaliacaoService } from '../services/fornecedor_avaliacao_service.js';

export class FornecedorHistoricoController {
  get = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorAvaliacaoFornecedorIdParamSchema.parse(req.params);
      const historico = await fornecedorAvaliacaoService.getHistorico(id);
      res.status(200).json(historico);
    } catch (error) {
      next(error);
    }
  };
}

export const fornecedorHistoricoController = new FornecedorHistoricoController();
