import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { createFornecedorSchema } from '../schemas/create_fornecedor_schema.js';
import { listFornecedoresQuerySchema } from '../schemas/list_fornecedores_schema.js';
import {
  fornecedorIdParamSchema,
  updateFornecedorSchema,
} from '../schemas/update_fornecedor_schema.js';
import { fornecedorService } from '../services/fornecedor_service.js';

export class FornecedorController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listFornecedoresQuerySchema.parse(req.query);
      const result = await fornecedorService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorIdParamSchema.parse(req.params);
      const fornecedor = await fornecedorService.findById(id);
      res.status(200).json(fornecedor);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createFornecedorSchema.parse(req.body);
      const fornecedor = await fornecedorService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES,
        entidade_id: fornecedor.id,
        metadata: { nome: fornecedor.nome, cnpj: fornecedor.cnpj },
      });
      res.status(201).json(fornecedor);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorIdParamSchema.parse(req.params);
      const body = updateFornecedorSchema.parse(req.body);
      const fornecedor = await fornecedorService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES,
        entidade_id: fornecedor.id,
      });
      res.status(200).json(fornecedor);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorIdParamSchema.parse(req.params);
      await fornecedorService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const fornecedorController = new FornecedorController();
