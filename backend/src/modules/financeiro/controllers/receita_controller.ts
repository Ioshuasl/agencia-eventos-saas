import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createReceitaParcelaSchema,
  createReceitaSchema,
  listReceitasQuerySchema,
  receitaIdNestedParamSchema,
  receitaIdParamSchema,
  receitaParcelaIdParamSchema,
  updateReceitaParcelaSchema,
  updateReceitaSchema,
} from '../schemas/receita_schema.js';
import { receitaService } from '../services/receita_service.js';

export class ReceitaController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listReceitasQuerySchema.parse(req.query);
      const result = await receitaService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = receitaIdParamSchema.parse(req.params);
      const receita = await receitaService.findById(id);
      res.status(200).json(receita);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createReceitaSchema.parse(req.body);
      const receita = await receitaService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.RECEITAS,
        entidade_id: receita.id,
        metadata: {
          evento_id: receita.evento_id,
          valor_total: receita.valor_total,
        },
      });
      res.status(201).json(receita);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = receitaIdParamSchema.parse(req.params);
      const body = updateReceitaSchema.parse(req.body);
      const receita = await receitaService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.RECEITAS,
        entidade_id: receita.id,
      });
      res.status(200).json(receita);
    } catch (error) {
      next(error);
    }
  };

  cancelar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = receitaIdParamSchema.parse(req.params);
      const receita = await receitaService.cancelar(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DEACTIVATE,
        entidade: ACTIVITY_ENTIDADE.RECEITAS,
        entidade_id: receita.id,
      });
      res.status(200).json(receita);
    } catch (error) {
      next(error);
    }
  };

  listParcelas = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { receitaId } = receitaIdNestedParamSchema.parse(req.params);
      const parcelas = await receitaService.listParcelas(receitaId);
      res.status(200).json({ parcelas });
    } catch (error) {
      next(error);
    }
  };

  getParcelaById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { receitaId, id } = receitaParcelaIdParamSchema.parse(req.params);
      const parcela = await receitaService.findParcelaById(receitaId, id);
      res.status(200).json(parcela);
    } catch (error) {
      next(error);
    }
  };

  createParcela = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { receitaId } = receitaIdNestedParamSchema.parse(req.params);
      const body = createReceitaParcelaSchema.parse(req.body);
      const parcela = await receitaService.createParcela(receitaId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.RECEITA_PARCELAS,
        entidade_id: parcela.id,
        metadata: { receita_id: receitaId },
      });
      res.status(201).json(parcela);
    } catch (error) {
      next(error);
    }
  };

  updateParcela = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { receitaId, id } = receitaParcelaIdParamSchema.parse(req.params);
      const body = updateReceitaParcelaSchema.parse(req.body);
      const parcela = await receitaService.updateParcela(receitaId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.RECEITA_PARCELAS,
        entidade_id: parcela.id,
      });
      res.status(200).json(parcela);
    } catch (error) {
      next(error);
    }
  };

  marcarParcelaPaga = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { receitaId, id } = receitaParcelaIdParamSchema.parse(req.params);
      const parcela = await receitaService.marcarParcelaPaga(receitaId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.RECEITA_PARCELAS,
        entidade_id: parcela.id,
        metadata: { status: parcela.status },
      });
      res.status(200).json(parcela);
    } catch (error) {
      next(error);
    }
  };

  removeParcela = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { receitaId, id } = receitaParcelaIdParamSchema.parse(req.params);
      await receitaService.deleteParcela(receitaId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.RECEITA_PARCELAS,
        entidade_id: id,
        metadata: { receita_id: receitaId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const receitaController = new ReceitaController();
