import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createDespesaRecorrenteSchema,
  despesaRecorrenteIdParamSchema,
  listDespesasRecorrentesQuerySchema,
  updateDespesaRecorrenteSchema,
} from '../schemas/despesa_recorrente_schema.js';
import { despesaRecorrenteService } from '../services/despesa_recorrente_service.js';

export class DespesaRecorrenteController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listDespesasRecorrentesQuerySchema.parse(req.query);
      const result = await despesaRecorrenteService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaRecorrenteIdParamSchema.parse(req.params);
      const despesa = await despesaRecorrenteService.findById(id);
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createDespesaRecorrenteSchema.parse(req.body);
      const despesa = await despesaRecorrenteService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS_RECORRENTES,
        entidade_id: despesa.id,
        metadata: {
          descricao: despesa.descricao,
          valor: despesa.valor,
          periodicidade: despesa.periodicidade,
        },
      });
      res.status(201).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaRecorrenteIdParamSchema.parse(req.params);
      const body = updateDespesaRecorrenteSchema.parse(req.body);
      const despesa = await despesaRecorrenteService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS_RECORRENTES,
        entidade_id: despesa.id,
      });
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaRecorrenteIdParamSchema.parse(req.params);
      await despesaRecorrenteService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS_RECORRENTES,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const despesaRecorrenteController = new DespesaRecorrenteController();
