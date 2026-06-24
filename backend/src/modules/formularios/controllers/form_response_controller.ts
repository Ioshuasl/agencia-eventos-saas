import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { submitFormResponseSchema } from '../schemas/submit_form_response_schema.js';
import {
  updateFormResponseParamsSchema,
  updateFormResponseSchema,
} from '../schemas/update_form_response_schema.js';
import { formResponseService } from '../services/form_response_service.js';

export class FormResponseController {
  submit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = submitFormResponseSchema.parse(req.body);
      const userId = req.user!.id;
      const detail = await formResponseService.submit(userId, body);
      logUserActivity(req, {
        userId,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORM_RESPONSES,
        entidade_id: detail.id,
        metadata: {
          evento_id: detail.evento_id,
          diaria_id: detail.diaria_id,
          ponto_id: detail.ponto_id,
          form_version_id: detail.form_version_id,
          enviado_em: detail.enviado_em,
        },
      });
      res.status(201).json(detail);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = updateFormResponseParamsSchema.parse(req.params);
      const body = updateFormResponseSchema.parse(req.body);
      await formResponseService.update(req.user!.id, id, body);
      res.json({});
    } catch (error) {
      next(error);
    }
  };
}

export const formResponseController = new FormResponseController();
