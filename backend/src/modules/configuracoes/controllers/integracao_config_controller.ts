import type { Request, Response, NextFunction } from 'express';

import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import { upsertIntegracaoConfigSchema } from '../schemas/integracao_config_schema.js';
import { integracaoConfigService } from '../services/integracao_config_service.js';

export class IntegracaoConfigController {
  list = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const integracoes = await integracaoConfigService.listGrouped();
      res.status(200).json(integracoes);
    } catch (error) {
      next(error);
    }
  };

  upsertBatch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = upsertIntegracaoConfigSchema.parse(req.body);
      const integracoes = await integracaoConfigService.upsertBatch(body);

      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CONFIGURACOES_INTEGRACOES,
        metadata: {
          total: body.integracoes.length,
          provedores: [...new Set(body.integracoes.map((item) => item.provedor))],
        },
      });

      res.status(200).json(integracoes);
    } catch (error) {
      next(error);
    }
  };
}

export const integracaoConfigController = new IntegracaoConfigController();
