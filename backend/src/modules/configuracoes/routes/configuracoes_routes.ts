import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { upload } from '../../../shared/middlewares/upload_middleware.js';
import { empresaConfigController } from '../controllers/empresa_config_controller.js';
import { segurancaController } from '../controllers/seguranca_controller.js';
import { integracaoConfigRoutes } from './integracao_config_routes.js';

const configuracoesRoutes = Router();

configuracoesRoutes.use(authenticate);

configuracoesRoutes.get(
  '/empresa',
  authorize('configuracoes:read'),
  empresaConfigController.getEmpresa,
);
configuracoesRoutes.put(
  '/empresa',
  authorize('configuracoes:write'),
  empresaConfigController.updateEmpresa,
);
configuracoesRoutes.post(
  '/empresa/logo',
  authorize('configuracoes:write'),
  upload.single('logo'),
  empresaConfigController.uploadLogo,
);

configuracoesRoutes.get(
  '/autocadastro',
  authorize('configuracoes:read'),
  empresaConfigController.getAutocadastro,
);
configuracoesRoutes.put(
  '/autocadastro',
  authorize('configuracoes:write'),
  empresaConfigController.updateAutocadastro,
);

configuracoesRoutes.get(
  '/portais',
  authorize('configuracoes:read'),
  empresaConfigController.getPortais,
);
configuracoesRoutes.put(
  '/portais',
  authorize('configuracoes:write'),
  empresaConfigController.updatePortais,
);

configuracoesRoutes.get(
  '/seguranca',
  authorize('configuracoes:read'),
  segurancaController.getPainel,
);

configuracoesRoutes.use('/integracoes', integracaoConfigRoutes);

export { configuracoesRoutes };
