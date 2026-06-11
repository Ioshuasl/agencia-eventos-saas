import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  centroCustoIdParamSchema,
  createCentroCustoSchema,
  createEventoBudgetItemSchema,
  eventoBudgetEventoParamSchema,
  eventoBudgetItemParamSchema,
  listCentrosCustoQuerySchema,
  updateCentroCustoSchema,
  updateEventoBudgetItemSchema,
} from '../schemas/evento_budget_schema.js';
import { eventoBudgetService } from '../services/evento_budget_service.js';

export class EventoBudgetController {
  listCentros = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listCentrosCustoQuerySchema.parse(req.query);
      const result = await eventoBudgetService.listCentros(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getCentroById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = centroCustoIdParamSchema.parse(req.params);
      const centro = await eventoBudgetService.findCentroById(id);
      res.status(200).json(centro);
    } catch (error) {
      next(error);
    }
  };

  createCentro = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createCentroCustoSchema.parse(req.body);
      const centro = await eventoBudgetService.createCentro(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.CENTROS_CUSTO,
        entidade_id: centro.id,
        metadata: { nome: centro.nome },
      });
      res.status(201).json(centro);
    } catch (error) {
      next(error);
    }
  };

  updateCentro = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = centroCustoIdParamSchema.parse(req.params);
      const body = updateCentroCustoSchema.parse(req.body);
      const centro = await eventoBudgetService.updateCentro(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CENTROS_CUSTO,
        entidade_id: centro.id,
      });
      res.status(200).json(centro);
    } catch (error) {
      next(error);
    }
  };

  removeCentro = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = centroCustoIdParamSchema.parse(req.params);
      await eventoBudgetService.deleteCentro(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.CENTROS_CUSTO,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  getResumo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoBudgetEventoParamSchema.parse(req.params);
      const resumo = await eventoBudgetService.getResumo(eventoId);
      res.status(200).json(resumo);
    } catch (error) {
      next(error);
    }
  };

  listItens = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoBudgetEventoParamSchema.parse(req.params);
      const itens = await eventoBudgetService.listItens(eventoId);
      res.status(200).json(itens);
    } catch (error) {
      next(error);
    }
  };

  getItemById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoBudgetItemParamSchema.parse(req.params);
      const item = await eventoBudgetService.findItemById(eventoId, id);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  createItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = eventoBudgetEventoParamSchema.parse(req.params);
      const body = createEventoBudgetItemSchema.parse(req.body);
      const item = await eventoBudgetService.createItem(eventoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_BUDGET,
        entidade_id: item.id,
        metadata: { evento_id: eventoId, descricao: item.descricao },
      });
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };

  updateItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoBudgetItemParamSchema.parse(req.params);
      const body = updateEventoBudgetItemSchema.parse(req.body);
      const item = await eventoBudgetService.updateItem(eventoId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_BUDGET,
        entidade_id: item.id,
        metadata: { evento_id: eventoId },
      });
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  removeItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId, id } = eventoBudgetItemParamSchema.parse(req.params);
      await eventoBudgetService.deleteItem(eventoId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS_BUDGET,
        entidade_id: id,
        metadata: { evento_id: eventoId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const eventoBudgetController = new EventoBudgetController();
