import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { createOrcamentoSchema } from '../schemas/create_orcamento_schema.js';
import { listOrcamentosQuerySchema } from '../schemas/list_orcamentos_schema.js';
import {
  orcamentoIdParamSchema,
  updateOrcamentoSchema,
} from '../schemas/update_orcamento_schema.js';
import { versionarOrcamentoSchema } from '../schemas/versionar_orcamento_schema.js';
import { orcamentoService } from '../services/orcamento_service.js';

export class OrcamentoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listOrcamentosQuerySchema.parse(req.query);
      const result = await orcamentoService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = orcamentoIdParamSchema.parse(req.params);
      const orcamento = await orcamentoService.findById(id);
      res.status(200).json(orcamento);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createOrcamentoSchema.parse(req.body);
      const orcamento = await orcamentoService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTOS,
        entidade_id: orcamento.id,
        metadata: { cliente_id: orcamento.cliente_id },
      });
      res.status(201).json(orcamento);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = orcamentoIdParamSchema.parse(req.params);
      const body = updateOrcamentoSchema.parse(req.body);
      const orcamento = await orcamentoService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTOS,
        entidade_id: orcamento.id,
      });
      res.status(200).json(orcamento);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = orcamentoIdParamSchema.parse(req.params);
      await orcamentoService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTOS,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  versionar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = orcamentoIdParamSchema.parse(req.params);
      const body = versionarOrcamentoSchema.parse(req.body);
      const result = await orcamentoService.versionar(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTOS,
        entidade_id: result.nova_versao.id,
        metadata: {
          acao: 'versionar',
          versao_anterior_id: result.versao_anterior_id,
          orcamento_raiz_id: result.orcamento_raiz_id,
          versao: result.nova_versao.versao,
        },
      });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  listVersoes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = orcamentoIdParamSchema.parse(req.params);
      const versoes = await orcamentoService.listVersoes(id);
      res.status(200).json(versoes);
    } catch (error) {
      next(error);
    }
  };
}

export const orcamentoController = new OrcamentoController();
