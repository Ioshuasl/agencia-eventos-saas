import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../helpers/activity_log_helper.js';
import {  createUsuarioAdminSchema,
  listUsuariosAdminQuerySchema,
  updateUsuarioAdminSchema,
  usuarioAdminIdParamSchema,
} from '../schemas/usuario_admin_schema.js';
import { usuarioAdminService } from '../services/usuario_admin_service.js';

export class UsuarioAdminController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listUsuariosAdminQuerySchema.parse(req.query);
      const result = await usuarioAdminService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = usuarioAdminIdParamSchema.parse(req.params);
      const admin = await usuarioAdminService.findById(id);
      res.status(200).json(admin);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createUsuarioAdminSchema.parse(req.body);
      const admin = await usuarioAdminService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.USUARIOS_ADMIN,
        entidade_id: admin.id,
        metadata: { user_id: admin.user_id, nome: admin.nome },
      });
      res.status(201).json(admin);    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = usuarioAdminIdParamSchema.parse(req.params);
      const body = updateUsuarioAdminSchema.parse(req.body);
      const actorId = req.user!.id;
      const admin = await usuarioAdminService.update(id, body, actorId);
      logUserActivity(req, {
        userId: actorId,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.USUARIOS_ADMIN,
        entidade_id: admin.id,
      });
      res.status(200).json(admin);    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = usuarioAdminIdParamSchema.parse(req.params);
      const actorId = req.user!.id;
      await usuarioAdminService.delete(id, actorId);
      logUserActivity(req, {
        userId: actorId,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.USUARIOS_ADMIN,
        entidade_id: id,
      });
      res.status(204).send();    } catch (error) {
      next(error);
    }
  };
}

export const usuarioAdminController = new UsuarioAdminController();
