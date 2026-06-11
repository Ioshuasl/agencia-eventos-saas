import type { Request, Response, NextFunction } from 'express';
import {
  checklistDiarioIdParamSchema,
  createChecklistDiarioSchema,
  listChecklistDiarioQuerySchema,
  updateChecklistDiarioSchema,
} from '../schemas/user_checklist_diario_schema.js';
import { userChecklistDiarioService } from '../services/user_checklist_diario_service.js';

export class UserChecklistDiarioController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listChecklistDiarioQuerySchema.parse(req.query);
      const result = await userChecklistDiarioService.list(
        query,
        req.user!.id,
        req.user!.permissions,
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = checklistDiarioIdParamSchema.parse(req.params);
      const item = await userChecklistDiarioService.findById(
        id,
        req.user!.id,
        req.user!.permissions,
      );
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createChecklistDiarioSchema.parse(req.body);
      const item = await userChecklistDiarioService.create(req.user!.id, body);
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = checklistDiarioIdParamSchema.parse(req.params);
      const body = updateChecklistDiarioSchema.parse(req.body);
      const item = await userChecklistDiarioService.update(
        id,
        body,
        req.user!.id,
        req.user!.permissions,
      );
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = checklistDiarioIdParamSchema.parse(req.params);
      await userChecklistDiarioService.delete(id, req.user!.id, req.user!.permissions);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const userChecklistDiarioController = new UserChecklistDiarioController();
