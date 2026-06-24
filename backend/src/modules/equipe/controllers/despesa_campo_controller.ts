import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/users_public.js';
import {
  createDespesaCampoSchema,
  despesaCampoIdParamSchema,
  listDespesasCampoQuerySchema,
} from '../schemas/despesa_campo_schema.js';
import { despesaCampoService } from '../services/despesa_campo_service.js';

export class DespesaCampoController {
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createDespesaCampoSchema.parse(req.body);
      const despesa = await despesaCampoService.create(req.user!.id, body, req.file);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
        metadata: {
          evento_id: despesa.evento_id,
          tipo: despesa.tipo,
          valor: despesa.valor,
          origem: 'campo',
        },
      });
      res.status(201).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listDespesasCampoQuerySchema.parse(req.query);
      const result = await despesaCampoService.list(req.user!.id, query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  uploadComprovante = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaCampoIdParamSchema.parse(req.params);
      const despesa = await despesaCampoService.uploadComprovante(req.user!.id, id, req.file);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.DESPESAS,
        entidade_id: despesa.id,
        metadata: { acao: 'upload_comprovante', origem: 'campo' },
      });
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = despesaCampoIdParamSchema.parse(req.params);
      const despesa = await despesaCampoService.findByIdForMembro(req.user!.id, id);
      res.status(200).json(despesa);
    } catch (error) {
      next(error);
    }
  };
}

export const despesaCampoController = new DespesaCampoController();
