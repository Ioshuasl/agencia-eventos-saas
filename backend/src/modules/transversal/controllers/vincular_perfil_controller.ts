import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { userIdParamSchema } from '../../users/schemas/user_schema.js';
import {
  criarEVincularPerfilSchema,
  vincularPerfilSchema,
} from '../schemas/vincular_perfil_schema.js';
import { vincularPerfilService } from '../services/vincular_perfil_service.js';

export class VincularPerfilController {
  vincular = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = userIdParamSchema.parse(req.params);
      const body = vincularPerfilSchema.parse(req.body);
      const result = await vincularPerfilService.vincular(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.USERS,
        entidade_id: result.user.id,
        metadata: { perfil: body.perfil, perfil_id: body.perfil_id, vinculo: 'perfil' },
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  criarEVincular = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = criarEVincularPerfilSchema.parse(req.body);
      const result = await vincularPerfilService.criarEVincular(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.USERS,
        entidade_id: result.user.id,
        metadata: { perfil: body.perfil, perfil_id: body.perfil_id, vinculo: 'perfil' },
      });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const vincularPerfilController = new VincularPerfilController();
