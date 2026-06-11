import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createOrcamentoItemSchema,
  orcamentoItemIdParamSchema,
  updateOrcamentoItemSchema,
} from '../schemas/orcamento_item_schema.js';
import { orcamentoItemService } from '../services/orcamento_item_service.js';

export class OrcamentoItemController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { orcamentoId } = orcamentoItemIdParamSchema
        .pick({ orcamentoId: true })
        .parse(req.params);
      const itens = await orcamentoItemService.list(orcamentoId);
      res.status(200).json(itens);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { orcamentoId, id } = orcamentoItemIdParamSchema.parse(req.params);
      const item = await orcamentoItemService.findById(orcamentoId, id);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { orcamentoId } = orcamentoItemIdParamSchema
        .pick({ orcamentoId: true })
        .parse(req.params);
      const body = createOrcamentoItemSchema.parse(req.body);
      const item = await orcamentoItemService.create(orcamentoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTO_ITENS,
        entidade_id: item.id,
        metadata: { orcamento_id: orcamentoId },
      });
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { orcamentoId, id } = orcamentoItemIdParamSchema.parse(req.params);
      const body = updateOrcamentoItemSchema.parse(req.body);
      const item = await orcamentoItemService.update(orcamentoId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTO_ITENS,
        entidade_id: item.id,
      });
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { orcamentoId, id } = orcamentoItemIdParamSchema.parse(req.params);
      await orcamentoItemService.delete(orcamentoId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTO_ITENS,
        entidade_id: id,
        metadata: { orcamento_id: orcamentoId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const orcamentoItemController = new OrcamentoItemController();
