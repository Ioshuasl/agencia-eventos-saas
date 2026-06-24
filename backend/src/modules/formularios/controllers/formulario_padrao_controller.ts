import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  formularioPadraoTipoParamSchema,
  personalizarFormularioPadraoSchema,
} from '../schemas/formulario_padrao_schema.js';
import { formularioPadraoService } from '../services/formulario_padrao_service.js';

export class FormularioPadraoController {
  list = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await formularioPadraoService.list();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  personalizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { tipo } = formularioPadraoTipoParamSchema.parse(req.params);
      const body = personalizarFormularioPadraoSchema.parse(req.body ?? {});
      const template = await formularioPadraoService.personalizar(tipo, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.CREATE,
        entidade: ACTIVITY_ENTIDADE.FORM_TEMPLATES,
        entidade_id: template.id,
        metadata: { nome: template.nome, tipo_padrao: tipo, acao: 'personalizar_padrao' },
      });
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  };
}

export const formularioPadraoController = new FormularioPadraoController();
