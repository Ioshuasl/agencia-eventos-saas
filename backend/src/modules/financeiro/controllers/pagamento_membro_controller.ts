import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createPagamentoMembroSchema,
  listPagamentosMembrosQuerySchema,
  pagamentoMembroIdParamSchema,
  registrarPagamentoMembroSchema,
  updatePagamentoMembroSchema,
} from '../schemas/pagamento_membro_schema.js';
import { pagamentoMembroService } from '../services/pagamento_membro_service.js';

export class PagamentoMembroController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listPagamentosMembrosQuerySchema.parse(req.query);
      const result = await pagamentoMembroService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = pagamentoMembroIdParamSchema.parse(req.params);
      const pagamento = await pagamentoMembroService.findById(id);
      res.status(200).json(pagamento);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createPagamentoMembroSchema.parse(req.body);
      const pagamento = await pagamentoMembroService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.PAGAMENTOS_MEMBROS,
        entidade_id: pagamento.id,
        metadata: {
          evento_id: pagamento.evento_id,
          membro_id: pagamento.membro_id,
          valor_total: pagamento.valor_total,
        },
      });
      res.status(201).json(pagamento);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = pagamentoMembroIdParamSchema.parse(req.params);
      const body = updatePagamentoMembroSchema.parse(req.body);
      const pagamento = await pagamentoMembroService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.PAGAMENTOS_MEMBROS,
        entidade_id: pagamento.id,
      });
      res.status(200).json(pagamento);
    } catch (error) {
      next(error);
    }
  };

  pagar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = pagamentoMembroIdParamSchema.parse(req.params);
      const body = registrarPagamentoMembroSchema.parse(req.body);
      const pagamento = await pagamentoMembroService.registrarPagamento(id, body.valor);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.PAGAMENTOS_MEMBROS,
        entidade_id: pagamento.id,
        metadata: {
          valor_pago: pagamento.valor_pago,
          saldo: pagamento.saldo,
        },
      });
      res.status(200).json(pagamento);
    } catch (error) {
      next(error);
    }
  };
}

export const pagamentoMembroController = new PagamentoMembroController();
