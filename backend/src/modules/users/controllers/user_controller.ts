import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../helpers/activity_log_helper.js';
import { setUserRolesSchema } from '../schemas/assign_role_schema.js';import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userIdParamSchema,
} from '../schemas/user_schema.js';
import { roleService } from '../services/role_service.js';
import { userService } from '../services/user_service.js';

export class UserController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listUsersQuerySchema.parse(req.query);
      const result = await userService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = userIdParamSchema.parse(req.params);
      const user = await userService.findById(id);
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await userService.findById(req.user!.id);
      res.status(200).json({
        ...user,
        permissions: req.user!.permissions,
      });
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createUserSchema.parse(req.body);
      const user = await userService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.USERS,
        entidade_id: user.id,
        metadata: { email: user.email, tipo: user.tipo },
      });
      res.status(201).json(user);    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = userIdParamSchema.parse(req.params);
      const body = updateUserSchema.parse(req.body);
      const user = await userService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.USERS,
        entidade_id: user.id,
      });
      res.status(200).json(user);    } catch (error) {
      next(error);
    }
  };

  deactivate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = userIdParamSchema.parse(req.params);
      const actorId = req.user!.id;
      const user = await userService.deactivate(id, actorId);
      logUserActivity(req, {
        userId: actorId,
        acao: ACTIVITY_ACAO.DEACTIVATE,
        entidade: ACTIVITY_ENTIDADE.USERS,
        entidade_id: user.id,
      });
      res.status(200).json(user);    } catch (error) {
      next(error);
    }
  };

  getRoles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = userIdParamSchema.parse(req.params);
      const result = await roleService.getUserRoles(id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  setRoles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = userIdParamSchema.parse(req.params);
      const body = setUserRolesSchema.parse(req.body);
      const result = await roleService.setUserRoles(id, body.role_ids);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.ASSIGN,
        entidade: ACTIVITY_ENTIDADE.ROLES,
        entidade_id: id,
        metadata: { role_ids: body.role_ids },
      });
      res.status(200).json(result);    } catch (error) {
      next(error);
    }
  };
}

export const userController = new UserController();
