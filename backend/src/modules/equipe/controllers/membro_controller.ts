import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/users_public.js';
import { agendaMembroQuerySchema } from '../schemas/diaria_schema.js';
import {
  createMembroSchema,
  listMembrosQuerySchema,
  membroIdParamSchema,
  setMembroTagsSchema,
  updateMembroSchema,
} from '../schemas/membro_schema.js';
import { diariaService } from '../services/diaria_service.js';
import { membroService } from '../services/membro_service.js';

export class MembroController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listMembrosQuerySchema.parse(req.query);
      const result = await membroService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getAgenda = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const query = agendaMembroQuerySchema.parse(req.query);
      const agenda = await diariaService.getAgendaMembro(id, query);
      res.status(200).json(agenda);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const membro = await membroService.findById(id);
      res.status(200).json(membro);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createMembroSchema.parse(req.body);
      const membro = await membroService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.MEMBROS,
        entidade_id: membro.id,
        metadata: { nome: membro.nome, cpf: membro.cpf },
      });
      res.status(201).json(membro);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const body = updateMembroSchema.parse(req.body);
      const membro = await membroService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.MEMBROS,
        entidade_id: membro.id,
      });
      res.status(200).json(membro);
    } catch (error) {
      next(error);
    }
  };

  inativar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const membro = await membroService.inativar(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DEACTIVATE,
        entidade: ACTIVITY_ENTIDADE.MEMBROS,
        entidade_id: membro.id,
      });
      res.status(200).json(membro);
    } catch (error) {
      next(error);
    }
  };

  getTags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const tags = await membroService.getTags(id);
      res.status(200).json({ tags });
    } catch (error) {
      next(error);
    }
  };

  setTags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = membroIdParamSchema.parse(req.params);
      const body = setMembroTagsSchema.parse(req.body);
      const membro = await membroService.setTags(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.ASSIGN,
        entidade: ACTIVITY_ENTIDADE.MEMBROS,
        entidade_id: membro.id,
        metadata: { tag_ids: body.tag_ids },
      });
      res.status(200).json(membro);
    } catch (error) {
      next(error);
    }
  };
}

export const membroController = new MembroController();
