import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  portalClienteListQuerySchema,
  portalClienteOrcamentosQuerySchema,
} from '../schemas/portal_cliente_schema.js';
import { portalClienteService } from '../services/portal_cliente_service.js';

function getClienteId(req: Request): number {
  const clienteId = req.portalScope?.clienteId;
  if (clienteId == null) {
    throw new AppError(403, 'Acesso restrito ao portal do cliente');
  }
  return clienteId;
}

export const portalClienteController = {
  listOrcamentos: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = portalClienteOrcamentosQuerySchema.parse(req.query);
      const result = await portalClienteService.listOrcamentos(getClienteId(req), query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  listEventos: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = portalClienteListQuerySchema.parse(req.query);
      const result = await portalClienteService.listEventos(getClienteId(req), query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  listParcelas: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = portalClienteListQuerySchema.parse(req.query);
      const result = await portalClienteService.listParcelas(getClienteId(req), query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};
