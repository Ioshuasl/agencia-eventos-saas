import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../helpers/activity_log_helper.js';
import {  cargoIdParamSchema,
  createCargoSchema,
  listCargosQuerySchema,
  updateCargoSchema,
} from '../schemas/cargo_schema.js';
import { cargoService } from '../services/cargo_service.js';

export class CargoController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listCargosQuerySchema.parse(req.query);
      const result = await cargoService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = cargoIdParamSchema.parse(req.params);
      const cargo = await cargoService.findById(id);
      res.status(200).json(cargo);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createCargoSchema.parse(req.body);
      const cargo = await cargoService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.CARGOS,
        entidade_id: cargo.id,
        metadata: { nome: cargo.nome },
      });
      res.status(201).json(cargo);    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = cargoIdParamSchema.parse(req.params);
      const body = updateCargoSchema.parse(req.body);
      const cargo = await cargoService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CARGOS,
        entidade_id: cargo.id,
      });
      res.status(200).json(cargo);    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = cargoIdParamSchema.parse(req.params);
      await cargoService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.CARGOS,
        entidade_id: id,
      });
      res.status(204).send();    } catch (error) {
      next(error);
    }
  };
}

export const cargoController = new CargoController();
