import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/users_public.js';
import {
  createFornecedorContatoSchema,
  fornecedorContatoFornecedorIdParamSchema,
  fornecedorContatoIdParamSchema,
  updateFornecedorContatoSchema,
} from '../schemas/fornecedor_contato_schema.js';
import { fornecedorContatoService } from '../services/fornecedor_contato_service.js';

export class FornecedorContatoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorContatoFornecedorIdParamSchema.parse(req.params);
      const items = await fornecedorContatoService.list(id);
      res.status(200).json(items);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, contatoId } = fornecedorContatoIdParamSchema.parse(req.params);
      const item = await fornecedorContatoService.findById(id, contatoId);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = fornecedorContatoFornecedorIdParamSchema.parse(req.params);
      const body = createFornecedorContatoSchema.parse(req.body);
      const item = await fornecedorContatoService.create(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES_CONTATOS,
        entidade_id: item.id,
        metadata: { fornecedor_id: id, nome: item.nome },
      });
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, contatoId } = fornecedorContatoIdParamSchema.parse(req.params);
      const body = updateFornecedorContatoSchema.parse(req.body);
      const item = await fornecedorContatoService.update(id, contatoId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES_CONTATOS,
        entidade_id: item.id,
        metadata: { fornecedor_id: id },
      });
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, contatoId } = fornecedorContatoIdParamSchema.parse(req.params);
      await fornecedorContatoService.delete(id, contatoId);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.FORNECEDORES_CONTATOS,
        entidade_id: contatoId,
        metadata: { fornecedor_id: id },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const fornecedorContatoController = new FornecedorContatoController();
