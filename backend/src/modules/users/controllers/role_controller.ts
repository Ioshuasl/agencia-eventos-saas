import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../helpers/activity_log_helper.js';
import { setRolePermissionsSchema } from '../schemas/assign_role_schema.js';import {
  createRoleSchema,
  listRolesQuerySchema,
  roleIdParamSchema,
  updateRoleSchema,
} from '../schemas/role_schema.js';
import { roleService } from '../services/role_service.js';

export class RoleController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listRolesQuerySchema.parse(req.query);
      const result = await roleService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = roleIdParamSchema.parse(req.params);
      const role = await roleService.findById(id);
      res.status(200).json(role);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createRoleSchema.parse(req.body);
      const role = await roleService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.ROLES,
        entidade_id: role.id,
        metadata: { nome: role.nome },
      });
      res.status(201).json(role);    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = roleIdParamSchema.parse(req.params);
      const body = updateRoleSchema.parse(req.body);
      const role = await roleService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.ROLES,
        entidade_id: role.id,
      });
      res.status(200).json(role);    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = roleIdParamSchema.parse(req.params);
      await roleService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.ROLES,
        entidade_id: id,
      });
      res.status(204).send();    } catch (error) {
      next(error);
    }
  };

  setPermissions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = roleIdParamSchema.parse(req.params);
      const body = setRolePermissionsSchema.parse(req.body);
      const role = await roleService.setPermissions(id, body.permission_ids);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.ASSIGN,
        entidade: ACTIVITY_ENTIDADE.ROLES,
        entidade_id: role.id,
        metadata: { permission_ids: body.permission_ids },
      });
      res.status(200).json(role);    } catch (error) {
      next(error);
    }
  };
}

export const roleController = new RoleController();
