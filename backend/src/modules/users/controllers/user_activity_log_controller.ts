import type { Request, Response, NextFunction } from 'express';
import {
  activityLogIdParamSchema,
  listActivityLogQuerySchema,
} from '../schemas/user_activity_log_schema.js';
import { userActivityLogService } from '../services/user_activity_log_service.js';

export class UserActivityLogController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listActivityLogQuerySchema.parse(req.query);
      const result = await userActivityLogService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = activityLogIdParamSchema.parse(req.params);
      const log = await userActivityLogService.findById(id);
      res.status(200).json(log);
    } catch (error) {
      next(error);
    }
  };
}

export const userActivityLogController = new UserActivityLogController();
