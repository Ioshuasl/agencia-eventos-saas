import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createEventoNotaFiscalSchema,
  eventoNotaFiscalIdParamSchema,
  listEventoNotasFiscaisQuerySchema,
  updateEventoNotaFiscalSchema,
} from '../schemas/evento_nota_fiscal_schema.js';
import { eventoNotaFiscalService } from '../services/evento_nota_fiscal_service.js';

export class EventoNotaFiscalController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoNotaFiscalIdParamSchema.pick({ eventoId: true }).parse(req.params);
      const query = listEventoNotasFiscaisQuerySchema.parse(req.query);
      const result = await eventoNotaFiscalService.list(eventoId, query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoNotaFiscalIdParamSchema.parse(req.params);
      const nota = await eventoNotaFiscalService.findById(eventoId, id);
      res.status(200).json(nota);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoNotaFiscalIdParamSchema.pick({ eventoId: true }).parse(req.params);
      const body = createEventoNotaFiscalSchema.parse(req.body);
      const nota = await eventoNotaFiscalService.create(eventoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,
        entidade_id: nota.id,
        metadata: {
          evento_id: eventoId,
          numero: nota.numero,
          tipo: nota.tipo,
        },
      });
      res.status(201).json(nota);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoNotaFiscalIdParamSchema.parse(req.params);
      const body = updateEventoNotaFiscalSchema.parse(req.body);
      const nota = await eventoNotaFiscalService.update(eventoId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,
        entidade_id: nota.id,
        metadata: { evento_id: eventoId },
      });
      res.status(200).json(nota);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoNotaFiscalIdParamSchema.parse(req.params);
      await eventoNotaFiscalService.delete(eventoId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,
        entidade_id: id,
        metadata: { evento_id: eventoId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  uploadArquivo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoNotaFiscalIdParamSchema.parse(req.params);
      const nota = await eventoNotaFiscalService.uploadArquivo(eventoId, id, req.file);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.NOTAS_FISCAIS,
        entidade_id: nota.id,
        metadata: { evento_id: eventoId, acao: 'upload_arquivo' },
      });
      res.status(200).json(nota);
    } catch (error) {
      next(error);
    }
  };
}

export const eventoNotaFiscalController = new EventoNotaFiscalController();
