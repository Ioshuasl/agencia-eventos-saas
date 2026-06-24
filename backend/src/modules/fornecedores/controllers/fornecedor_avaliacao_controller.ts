import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/users_public.js';
import {
  createFornecedorAvaliacaoSchema,
  fornecedorAvaliacaoFornecedorIdParamSchema,
} from '../schemas/fornecedor_avaliacao_schema.js';
import { fornecedorAvaliacaoService } from '../services/fornecedor_avaliacao_service.js';

export class FornecedorAvaliacaoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorAvaliacaoFornecedorIdParamSchema.parse(req.params);
      const items = await fornecedorAvaliacaoService.list(id);
      res.status(200).json(items);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorAvaliacaoFornecedorIdParamSchema.parse(req.params);
      const body = createFornecedorAvaliacaoSchema.parse(req.body);
      const item = await fornecedorAvaliacaoService.create(id, req.user!.id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES_AVALIACOES,
        entidade_id: item.id,
        metadata: { fornecedor_id: id, evento_id: item.evento_id, nota: item.nota },
      });
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };
}

export const fornecedorAvaliacaoController = new FornecedorAvaliacaoController();
