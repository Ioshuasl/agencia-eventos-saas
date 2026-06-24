import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createEventoMembroSchema,
  eventoMembroIdParamSchema,
  updateEventoMembroSchema,
} from '../schemas/evento_membro_schema.js';
import { eventoMembroService } from '../services/evento_membro_service.js';

export class EventoMembroController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoMembroIdParamSchema.pick({ eventoId: true }).parse(req.params);
      const membros = await eventoMembroService.list(eventoId);
      res.status(200).json(membros);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoMembroIdParamSchema.parse(req.params);
      const vinculo = await eventoMembroService.findById(eventoId, id);
      res.status(200).json(vinculo);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoMembroIdParamSchema.pick({ eventoId: true }).parse(req.params);
      const body = createEventoMembroSchema.parse(req.body);
      const vinculo = await eventoMembroService.create(eventoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_MEMBROS,
        entidade_id: vinculo.id,
        metadata: { evento_id: eventoId, membro_id: vinculo.membro_id },
      });
      res.status(201).json(vinculo);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoMembroIdParamSchema.parse(req.params);
      const body = updateEventoMembroSchema.parse(req.body);
      const vinculo = await eventoMembroService.update(eventoId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_MEMBROS,
        entidade_id: vinculo.id,
        metadata: { evento_id: eventoId },
      });
      res.status(200).json(vinculo);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoMembroIdParamSchema.parse(req.params);
      await eventoMembroService.delete(eventoId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_MEMBROS,
        entidade_id: id,
        metadata: { evento_id: eventoId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const eventoMembroController = new EventoMembroController();
