import type { Request, Response, NextFunction } from 'express';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { orcamentoIdParamSchema } from '../schemas/update_orcamento_schema.js';
import { aprovarOrcamentoSchema } from '../schemas/aprovar_orcamento_schema.js';
import { aprovarOrcamentoService } from '../services/aprovar_orcamento_service.js';

export class AprovarOrcamentoController {
  aprovar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = orcamentoIdParamSchema.parse(req.params);
      const body = aprovarOrcamentoSchema.parse(req.body);
      const result = await aprovarOrcamentoService.aprovar(id, body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.ORCAMENTOS,
        entidade_id: result.orcamento.id,
        metadata: {
          acao: 'aprovar',
          evento_id: result.evento.id,
          receita_id: result.receita.id,
        },
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const aprovarOrcamentoController = new AprovarOrcamentoController();
