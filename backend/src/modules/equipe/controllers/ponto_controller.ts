import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/users_public.js';
import {
  diariaPontosParamSchema,
  listPontosQuerySchema,
  pontoIdParamSchema,
  registrarPontoSchema,
} from '../schemas/registrar_ponto_schema.js';
import { pontoService } from '../services/ponto_service.js';

export class PontoController {
  registrar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = registrarPontoSchema.parse(req.body);
      const ponto = await pontoService.registrar(body, req.file);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.PONTOS,
        entidade_id: ponto.id,
        metadata: {
          diaria_id: ponto.diaria_id,
          tipo: ponto.tipo,
        },
      });
      res.status(201).json(ponto);
    } catch (error) {
      next(error);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listPontosQuerySchema.parse(req.query);
      const result = await pontoService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  listByDiaria = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = diariaPontosParamSchema.parse(req.params);
      const pontos = await pontoService.listByDiariaId(id);
      res.status(200).json(pontos);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = pontoIdParamSchema.parse(req.params);
      const ponto = await pontoService.findById(id);
      res.status(200).json(ponto);
    } catch (error) {
      next(error);
    }
  };
}

export const pontoController = new PontoController();
