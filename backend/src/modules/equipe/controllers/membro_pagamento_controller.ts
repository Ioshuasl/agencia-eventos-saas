import type { Request, Response, NextFunction } from 'express';
import {
  listMembroPagamentosQuerySchema,
  membroPagamentoIdParamSchema,
  saldoDevedorMembroQuerySchema,
} from '../schemas/membro_pagamento_schema.js';
import { membroPagamentoService } from '../services/membro_pagamento_service.js';

export class MembroPagamentoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listMembroPagamentosQuerySchema.parse(req.query);
      const result = await membroPagamentoService.list(req.user!.id, query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getSaldo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = saldoDevedorMembroQuerySchema.parse(req.query);
      const saldo = await membroPagamentoService.getSaldoDevedor(req.user!.id, query);
      res.status(200).json(saldo);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroPagamentoIdParamSchema.parse(req.params);
      const pagamento = await membroPagamentoService.findByIdForMembro(req.user!.id, id);
      res.status(200).json(pagamento);
    } catch (error) {
      next(error);
    }
  };
}

export const membroPagamentoController = new MembroPagamentoController();
