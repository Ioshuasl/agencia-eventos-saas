import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  portalFornecedorEventoParamsSchema,
  portalFornecedorListQuerySchema,
} from '../schemas/portal_fornecedor_schema.js';
import { portalFornecedorService } from '../services/portal_fornecedor_service.js';

function getFornecedorId(req: Request): number {
  const fornecedorId = req.portalScope?.fornecedorId;
  if (fornecedorId == null) {
    throw new AppError(403, 'Acesso restrito ao portal do fornecedor');
  }
  return fornecedorId;
}

export const portalFornecedorController = {
  listEventos: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = portalFornecedorListQuerySchema.parse(req.query);
      const result = await portalFornecedorService.listEventos(getFornecedorId(req), query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  getEventoById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { eventoId } = portalFornecedorEventoParamsSchema.parse(req.params);
      const result = await portalFornecedorService.getEventoById(getFornecedorId(req), eventoId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  listAvaliacoes: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = portalFornecedorListQuerySchema.parse(req.query);
      const result = await portalFornecedorService.listAvaliacoes(getFornecedorId(req), query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};
