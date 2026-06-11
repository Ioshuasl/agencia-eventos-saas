import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  clienteIdParamSchema,
  createClienteSchema,
  updateClienteSchema,
} from '../schemas/cliente_schema.js';
import { listClientesQuerySchema } from '../schemas/list_clientes_schema.js';
import { clienteService } from '../services/cliente_service.js';

export class ClienteController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listClientesQuerySchema.parse(req.query);
      const result = await clienteService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = clienteIdParamSchema.parse(req.params);
      const cliente = await clienteService.findById(id);
      res.status(200).json(cliente);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createClienteSchema.parse(req.body);
      const cliente = await clienteService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.CLIENTES,
        entidade_id: cliente.id,
        metadata: { tipo: cliente.tipo },
      });
      res.status(201).json(cliente);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = clienteIdParamSchema.parse(req.params);
      const body = updateClienteSchema.parse(req.body);
      const cliente = await clienteService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CLIENTES,
        entidade_id: cliente.id,
      });
      res.status(200).json(cliente);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = clienteIdParamSchema.parse(req.params);
      await clienteService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.CLIENTES,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const clienteController = new ClienteController();
