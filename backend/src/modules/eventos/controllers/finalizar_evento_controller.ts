import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { eventoIdParamSchema, finalizarEventoSchema } from '../schemas/finalizar_evento_schema.js';
import { finalizarEventoService } from '../services/finalizar_evento_service.js';

export class FinalizarEventoController {
  finalizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = eventoIdParamSchema.parse(req.params);
      finalizarEventoSchema.parse(req.body ?? {});
      const evento = await finalizarEventoService.finalizar(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.EVENTOS,
        entidade_id: evento.id,
        metadata: {
          acao: 'finalizar',
          status: evento.status,
        },
      });
      res.status(200).json(evento);
    } catch (error) {
      next(error);
    }
  };
}

export const finalizarEventoController = new FinalizarEventoController();
