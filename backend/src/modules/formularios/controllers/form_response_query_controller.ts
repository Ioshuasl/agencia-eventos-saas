import type { Request, Response, NextFunction } from 'express';
import {
  formResponseIdParamSchema,
  formResponsesPorDiariaQuerySchema,
  listFormResponsesQuerySchema,
} from '../schemas/list_form_responses_schema.js';
import { formResponseQueryService } from '../services/form_response_query_service.js';

export class FormResponseQueryController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listFormResponsesQuerySchema.parse(req.query);
      const result = await formResponseQueryService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = formResponseIdParamSchema.parse(req.params);
      const detail = await formResponseQueryService.getById(id);
      res.status(200).json(detail);
    } catch (error) {
      next(error);
    }
  };

  listGroupedByDiaria = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = formResponsesPorDiariaQuerySchema.parse(req.query);
      const result = await formResponseQueryService.listGroupedByDiaria(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const formResponseQueryController = new FormResponseQueryController();
