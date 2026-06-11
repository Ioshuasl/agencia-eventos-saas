import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../helpers/activity_log_helper.js';
import {  createPermissionSchema,
  listPermissionsQuerySchema,
  permissionIdParamSchema,
  updatePermissionSchema,
} from '../schemas/permission_schema.js';
import { permissionService } from '../services/permission_service.js';

export class PermissionController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listPermissionsQuerySchema.parse(req.query);
      const result = await permissionService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = permissionIdParamSchema.parse(req.params);
      const permission = await permissionService.findById(id);
      res.status(200).json(permission);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createPermissionSchema.parse(req.body);
      const permission = await permissionService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.PERMISSIONS,
        entidade_id: permission.id,
        metadata: { nome: permission.nome },
      });
      res.status(201).json(permission);    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = permissionIdParamSchema.parse(req.params);
      const body = updatePermissionSchema.parse(req.body);
      const permission = await permissionService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.PERMISSIONS,
        entidade_id: permission.id,
      });
      res.status(200).json(permission);    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = permissionIdParamSchema.parse(req.params);
      await permissionService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.PERMISSIONS,
        entidade_id: id,
      });
      res.status(204).send();    } catch (error) {
      next(error);
    }
  };
}

export const permissionController = new PermissionController();
