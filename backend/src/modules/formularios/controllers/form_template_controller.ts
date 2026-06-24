import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  duplicarFormularioSchema,
  instanciarFormularioSchema,
} from '../schemas/duplicar_formulario_schema.js';
import {
  createFormTemplateSchema,
  formTemplateIdParamSchema,
  listFormTemplatesQuerySchema,
  updateFormTemplateSchema,
} from '../schemas/create_form_template_schema.js';
import { formTemplateService } from '../services/form_template_service.js';

export class FormTemplateController {
  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = listFormTemplatesQuerySchema.parse(req.query);
      const result = await formTemplateService.list(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = formTemplateIdParamSchema.parse(req.params);
      const template = await formTemplateService.findById(id);
      res.status(200).json(template);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = createFormTemplateSchema.parse(req.body);
      const template = await formTemplateService.create(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORM_TEMPLATES,
        entidade_id: template.id,
        metadata: { nome: template.nome, tipo: template.tipo },
      });
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = formTemplateIdParamSchema.parse(req.params);
      const body = updateFormTemplateSchema.parse(req.body);
      const template = await formTemplateService.update(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.FORM_TEMPLATES,
        entidade_id: template.id,
      });
      res.status(200).json(template);
    } catch (error) {
      next(error);
    }
  };

  duplicar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = formTemplateIdParamSchema.parse(req.params);
      const body = duplicarFormularioSchema.parse(req.body ?? {});
      const template = await formTemplateService.duplicar(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORM_TEMPLATES,
        entidade_id: template.id,
        metadata: { nome: template.nome, origem_id: id, acao: 'duplicar' },
      });
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  };

  instanciar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = formTemplateIdParamSchema.parse(req.params);
      const body = instanciarFormularioSchema.parse(req.body ?? {});
      const template = await formTemplateService.instanciar(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORM_TEMPLATES,
        entidade_id: template.id,
        metadata: { nome: template.nome, origem_id: id, acao: 'instanciar' },
      });
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = formTemplateIdParamSchema.parse(req.params);
      await formTemplateService.delete(id);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.DELETE,
        entidade: ACTIVITY_ENTIDADE.FORM_TEMPLATES,
        entidade_id: id,
      });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

export const formTemplateController = new FormTemplateController();
