import type { Request, Response, NextFunction } from 'express';
import { appOperacionalQuerySchema } from '../schemas/app_operacional_schema.js';
import { appOperacionalService } from '../services/app_operacional_service.js';

export class AppOperacionalController {
  getDashboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = appOperacionalQuerySchema.parse(req.query);
      const dashboard = await appOperacionalService.getDashboard(req.user!.id, query);
      res.status(200).json(dashboard);
    } catch (error) {
      next(error);
    }
  };
}

export const appOperacionalController = new AppOperacionalController();
