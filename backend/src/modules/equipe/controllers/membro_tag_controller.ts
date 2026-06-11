import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createMembroTagSchema,
  listMembroTagsQuerySchema,
} from '../schemas/membro_tag_schema.js';
import { membroTagService } from '../services/membro_tag_service.js';

export class MembroTagController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listMembroTagsQuerySchema.parse(req.query);
      const result = await membroTagService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createMembroTagSchema.parse(req.body);
      const tag = await membroTagService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.MEMBRO_TAGS,
        entidade_id: tag.id,
        metadata: { nome: tag.nome },
      });
      res.status(201).json(tag);
    } catch (error) {
      next(error);
    }
  };
}

export const membroTagController = new MembroTagController();
