import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createEventoFornecedorSchema,
  eventoFornecedorIdParamSchema,
  updateEventoFornecedorSchema,
} from '../schemas/evento_fornecedor_schema.js';
import { eventoFornecedorService } from '../services/evento_fornecedor_service.js';

export class EventoFornecedorController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoFornecedorIdParamSchema.pick({ eventoId: true }).parse(req.params);
      const fornecedores = await eventoFornecedorService.list(eventoId);
      res.status(200).json(fornecedores);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoFornecedorIdParamSchema.parse(req.params);
      const vinculo = await eventoFornecedorService.findById(eventoId, id);
      res.status(200).json(vinculo);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoFornecedorIdParamSchema.pick({ eventoId: true }).parse(req.params);
      const body = createEventoFornecedorSchema.parse(req.body);
      const vinculo = await eventoFornecedorService.create(eventoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_FORNECEDORES,
        entidade_id: vinculo.id,
        metadata: { evento_id: eventoId, fornecedor_id: vinculo.fornecedor_id },
      });
      res.status(201).json(vinculo);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoFornecedorIdParamSchema.parse(req.params);
      const body = updateEventoFornecedorSchema.parse(req.body);
      const vinculo = await eventoFornecedorService.update(eventoId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_FORNECEDORES,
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
      const { eventoId, id } = eventoFornecedorIdParamSchema.parse(req.params);
      await eventoFornecedorService.delete(eventoId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_FORNECEDORES,
        entidade_id: id,
        metadata: { evento_id: eventoId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const eventoFornecedorController = new EventoFornecedorController();
