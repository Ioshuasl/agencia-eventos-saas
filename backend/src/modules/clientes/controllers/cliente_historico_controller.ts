import type { Request, Response, NextFunction } from 'express';
import { clienteIdParamSchema } from '../schemas/cliente_schema.js';
import { clienteHistoricoService } from '../services/cliente_historico_service.js';

export class ClienteHistoricoController {
  get = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = clienteIdParamSchema.parse(req.params);
      const historico = await clienteHistoricoService.getConsolidado(id);
      res.status(200).json(historico);
    } catch (error) {
      next(error);
    }
  };
}

export const clienteHistoricoController = new ClienteHistoricoController();
