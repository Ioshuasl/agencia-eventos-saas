import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../shared/utils/app_error.js';
import { ACTIVITY_ACAO, ACTIVITY_ENTIDADE, logUserActivity } from '../../users/helpers/activity_log_helper.js';
import {
  updateAutocadastroConfigSchema,
  updateEmpresaConfigSchema,
  updatePortaisConfigSchema,
} from '../schemas/empresa_config_schema.js';
import { empresaConfigService } from '../services/empresa_config_service.js';

export class EmpresaConfigController {
  getEmpresa = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const empresa = await empresaConfigService.getEmpresaPublic();
      res.status(200).json(empresa);
    } catch (error) {
      next(error);
    }
  };

  updateEmpresa = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = updateEmpresaConfigSchema.parse(req.body);
      const empresa = await empresaConfigService.updateEmpresa(body);
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CONFIGURACOES_EMPRESA,
        entidade_id: empresa.id,
      });
      res.status(200).json(empresa);
    } catch (error) {
      next(error);
    }
  };

  uploadLogo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.file) {
        throw new AppError(400, 'Arquivo logo é obrigatório — use campo multipart "logo"');
      }

      const empresa = await empresaConfigService.uploadLogo({
        buffer: req.file.buffer,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
      });

      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CONFIGURACOES_EMPRESA,
        entidade_id: empresa.id,
        metadata: { logo_url: empresa.logo_url },
      });

      res.status(200).json(empresa);
    } catch (error) {
      next(error);
    }
  };

  getAutocadastro = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const flags = await empresaConfigService.getAutocadastroFlags();
      res.status(200).json(flags);
    } catch (error) {
      next(error);
    }
  };

  updateAutocadastro = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = updateAutocadastroConfigSchema.parse(req.body);
      const flags = await empresaConfigService.updateAutocadastro(body);
      const config = await empresaConfigService.getConfig();
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CONFIGURACOES_EMPRESA,
        entidade_id: config.id,
        metadata: { secao: 'autocadastro', ...flags },
      });
      res.status(200).json(flags);
    } catch (error) {
      next(error);
    }
  };

  getPortais = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const flags = await empresaConfigService.getPortalFlags();
      res.status(200).json(flags);
    } catch (error) {
      next(error);
    }
  };

  updatePortais = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = updatePortaisConfigSchema.parse(req.body);
      const flags = await empresaConfigService.updatePortais(body);
      const config = await empresaConfigService.getConfig();
      logUserActivity(req, {
        userId: req.user!.id,
        acao: ACTIVITY_ACAO.UPDATE,
        entidade: ACTIVITY_ENTIDADE.CONFIGURACOES_EMPRESA,
        entidade_id: config.id,
        metadata: { secao: 'portais', ...flags },
      });
      res.status(200).json(flags);
    } catch (error) {
      next(error);
    }
  };
}

export const empresaConfigController = new EmpresaConfigController();
