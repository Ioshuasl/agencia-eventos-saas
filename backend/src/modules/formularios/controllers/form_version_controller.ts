import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  createFormVersionSchema,
  formVersionParamSchema,
  updateFormVersionSchema,
} from '../schemas/form_version_schema.js';
import { formTemplateService } from '../services/form_template_service.js';
import { formVersionService } from '../services/form_version_service.js';

export class FormVersionController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { templateId } = formVersionParamSchema.pick({ templateId: true }).parse(req.params);
      const versoes = await formVersionService.list(templateId);
      res.status(200).json(versoes);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { templateId, id } = formVersionParamSchema.parse(req.params);
      const versao = await formVersionService.findById(templateId, id);
      res.status(200).json(versao);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { templateId } = formVersionParamSchema.pick({ templateId: true }).parse(req.params);
      const body = createFormVersionSchema.parse(req.body ?? {});
      const versao = await formVersionService.create(templateId, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORM_VERSIONS,
        entidade_id: versao.id,
        metadata: { template_id: templateId, versao: versao.versao },
      });
      res.status(201).json(versao);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { templateId, id } = formVersionParamSchema.parse(req.params);
      const body = updateFormVersionSchema.parse(req.body);
      const versao = await formVersionService.update(templateId, id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.FORM_VERSIONS,
        entidade_id: versao.id,
        metadata: { template_id: templateId },
      });
      res.status(200).json(versao);
    } catch (error) {
      next(error);
    }
  };

  publicar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { templateId, id } = formVersionParamSchema.parse(req.params);
      await formTemplateService.findById(templateId);
      const versao = await formVersionService.publicar(templateId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.FORM_VERSIONS,
        entidade_id: versao.id,
        metadata: { template_id: templateId, acao: 'publicar' },
      });
      res.status(200).json(versao);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { templateId, id } = formVersionParamSchema.parse(req.params);
      await formVersionService.delete(templateId, id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.FORM_VERSIONS,
        entidade_id: id,
        metadata: { template_id: templateId },
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const formVersionController = new FormVersionController();
