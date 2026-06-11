import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { cancelarEventoSchema, eventoIdParamSchema } from '../schemas/cancelar_evento_schema.js';
import { createEventoSchema } from '../schemas/create_evento_schema.js';
import { listEventosQuerySchema } from '../schemas/list_eventos_schema.js';
import { updateEventoSchema } from '../schemas/update_evento_schema.js';
import { eventoService } from '../services/evento_service.js';

export class EventoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listEventosQuerySchema.parse(req.query);
      const result = await eventoService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = eventoIdParamSchema.parse(req.params);
      const evento = await eventoService.findById(id);
      res.status(200).json(evento);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createEventoSchema.parse(req.body);
      const evento = await eventoService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS,
        entidade_id: evento.id,
        metadata: { orcamento_id: evento.orcamento_id, cliente_id: evento.cliente_id },
      });
      res.status(201).json(evento);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = eventoIdParamSchema.parse(req.params);
      const body = updateEventoSchema.parse(req.body);
      const evento = await eventoService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS,
        entidade_id: evento.id,
      });
      res.status(200).json(evento);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = eventoIdParamSchema.parse(req.params);
      await eventoService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  cancelar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = eventoIdParamSchema.parse(req.params);
      const body = cancelarEventoSchema.parse(req.body ?? {});
      const evento = await eventoService.cancelar(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS,
        entidade_id: evento.id,
        metadata: {
          acao: 'cancelar',
          status: evento.status,
          ...(body.motivo ? { motivo: body.motivo } : {}),
        },
      });
      res.status(200).json(evento);
    } catch (error) {
      next(error);
    }
  };
}

export const eventoController = new EventoController();
