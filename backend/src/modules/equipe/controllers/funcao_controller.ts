import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createFuncaoSchema,
  funcaoIdParamSchema,
  listFuncoesQuerySchema,
  updateFuncaoSchema,
} from '../schemas/funcao_schema.js';
import { funcaoService } from '../services/funcao_service.js';

export class FuncaoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listFuncoesQuerySchema.parse(req.query);
      const result = await funcaoService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = funcaoIdParamSchema.parse(req.params);
      const funcao = await funcaoService.findById(id);
      res.status(200).json(funcao);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createFuncaoSchema.parse(req.body);
      const funcao = await funcaoService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FUNCOES,
        entidade_id: funcao.id,
        metadata: { nome: funcao.nome },
      });
      res.status(201).json(funcao);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = funcaoIdParamSchema.parse(req.params);
      const body = updateFuncaoSchema.parse(req.body);
      const funcao = await funcaoService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.FUNCOES,
        entidade_id: funcao.id,
      });
      res.status(200).json(funcao);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = funcaoIdParamSchema.parse(req.params);
      await funcaoService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.FUNCOES,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const funcaoController = new FuncaoController();
