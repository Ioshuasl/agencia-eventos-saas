import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  clienteIdParamSchema,
  createClienteRepresentanteSchema,
  representanteIdParamSchema,
  updateClienteRepresentanteSchema,
} from '../schemas/cliente_representante_schema.js';
import { clienteRepresentanteService } from '../services/cliente_representante_service.js';

export class ClienteRepresentanteController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { clienteId } = clienteIdParamSchema.parse(req.params);
      const items = await clienteRepresentanteService.list(clienteId);
      res.status(200).json(items);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { clienteId, id } = representanteIdParamSchema.parse(req.params);
      const item = await clienteRepresentanteService.findById(clienteId, id);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { clienteId } = clienteIdParamSchema.parse(req.params);
      const body = createClienteRepresentanteSchema.parse(req.body);
      const item = await clienteRepresentanteService.create(clienteId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.CLIENTES_REPRESENTANTES,
        entidade_id: item.id,
        metadata: { cliente_id: clienteId, nome: item.nome },
      });
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { clienteId, id } = representanteIdParamSchema.parse(req.params);
      const body = updateClienteRepresentanteSchema.parse(req.body);
      const item = await clienteRepresentanteService.update(clienteId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CLIENTES_REPRESENTANTES,
        entidade_id: item.id,
        metadata: { cliente_id: clienteId },
      });
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { clienteId, id } = representanteIdParamSchema.parse(req.params);
      await clienteRepresentanteService.delete(clienteId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.CLIENTES_REPRESENTANTES,
        entidade_id: id,
        metadata: { cliente_id: clienteId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const clienteRepresentanteController = new ClienteRepresentanteController();
