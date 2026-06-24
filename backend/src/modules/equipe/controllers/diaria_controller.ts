import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/users_public.js';
import {
  createDiariaSchema,
  diariaIdParamSchema,
  listDiariasQuerySchema,
  updateDiariaSchema,
} from '../schemas/diaria_schema.js';
import { diariaService } from '../services/diaria_service.js';

export class DiariaController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listDiariasQuerySchema.parse(req.query);
      const result = await diariaService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = diariaIdParamSchema.parse(req.params);
      const diaria = await diariaService.findById(id);
      res.status(200).json(diaria);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createDiariaSchema.parse(req.body);
      const diaria = await diariaService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.DIARIAS,
        entidade_id: diaria.id,
        metadata: {
          evento_membro_id: diaria.evento_membro_id,
          data: diaria.data,
        },
      });
      res.status(201).json(diaria);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = diariaIdParamSchema.parse(req.params);
      const body = updateDiariaSchema.parse(req.body);
      const diaria = await diariaService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.DIARIAS,
        entidade_id: diaria.id,
      });
      res.status(200).json(diaria);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = diariaIdParamSchema.parse(req.params);
      await diariaService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.DIARIAS,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const diariaController = new DiariaController();
