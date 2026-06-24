import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { uploadComprovanteParamSchema } from '../schemas/comprovante_schema.js';
import {
  createDespesaSchema,
  despesaIdParamSchema,
  listDespesasQuerySchema,
  updateDespesaSchema,
} from '../schemas/despesa_schema.js';
import { despesaService } from '../services/despesa_service.js';

export class DespesaController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listDespesasQuerySchema.parse(req.query);
      const result = await despesaService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaIdParamSchema.parse(req.params);
      const despesa = await despesaService.findById(id);
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createDespesaSchema.parse(req.body);
      const despesa = await despesaService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
        metadata: {
          evento_id: despesa.evento_id,
          tipo: despesa.tipo,
          valor: despesa.valor,
        },
      });
      res.status(201).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaIdParamSchema.parse(req.params);
      const body = updateDespesaSchema.parse(req.body);
      const despesa = await despesaService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
      });
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  cancelar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaIdParamSchema.parse(req.params);
      const despesa = await despesaService.cancelar(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DEACTIVATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
      });
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  uploadComprovante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = uploadComprovanteParamSchema.parse(req.params);
      const despesa = await despesaService.uploadComprovante(id, req.file);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
        metadata: { acao: 'upload_comprovante' },
      });
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  pagar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaIdParamSchema.parse(req.params);
      const despesa = await despesaService.pagar(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
        metadata: { status: despesa.status },
      });
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };
}

export const despesaController = new DespesaController();
