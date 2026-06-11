import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createEventoCronogramaEtapaSchema,
  eventoCronogramaEtapaIdParamSchema,
  updateEventoCronogramaEtapaSchema,
} from '../schemas/evento_cronograma_schema.js';
import { eventoCronogramaService } from '../services/evento_cronograma_service.js';

export class EventoCronogramaController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoCronogramaEtapaIdParamSchema
        .pick({ eventoId: true })
        .parse(req.params);
      const etapas = await eventoCronogramaService.list(eventoId);
      res.status(200).json(etapas);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoCronogramaEtapaIdParamSchema.parse(req.params);
      const etapa = await eventoCronogramaService.findById(eventoId, id);
      res.status(200).json(etapa);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoCronogramaEtapaIdParamSchema
        .pick({ eventoId: true })
        .parse(req.params);
      const body = createEventoCronogramaEtapaSchema.parse(req.body);
      const etapa = await eventoCronogramaService.create(eventoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_CRONOGRAMA,
        entidade_id: etapa.id,
        metadata: { evento_id: eventoId, titulo: etapa.titulo },
      });
      res.status(201).json(etapa);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoCronogramaEtapaIdParamSchema.parse(req.params);
      const body = updateEventoCronogramaEtapaSchema.parse(req.body);
      const etapa = await eventoCronogramaService.update(eventoId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_CRONOGRAMA,
        entidade_id: etapa.id,
        metadata: { evento_id: eventoId },
      });
      res.status(200).json(etapa);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoCronogramaEtapaIdParamSchema.parse(req.params);
      await eventoCronogramaService.delete(eventoId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_CRONOGRAMA,
        entidade_id: id,
        metadata: { evento_id: eventoId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const eventoCronogramaController = new EventoCronogramaController();
