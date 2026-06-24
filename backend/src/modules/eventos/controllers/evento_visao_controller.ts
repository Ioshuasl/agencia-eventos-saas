import type { Request, Response, NextFunction } from 'express';
import { eventoIdParamSchema } from '../schemas/cancelar_evento_schema.js';
import { eventoVisaoService } from '../services/evento_visao_service.js';

export class EventoVisaoController {
  getVisaoOperacional = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = eventoIdParamSchema.parse(req.params);
      const visao = await eventoVisaoService.getVisaoOperacional(id);
      res.status(200).json(visao);
    } catch (error) {
      next(error);
    }
  };
}

export const eventoVisaoController = new EventoVisaoController();
