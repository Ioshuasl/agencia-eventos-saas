import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { alertaFinanceiroRoutes } from './alerta_financeiro_routes.js';
import { alertaOperacionalRoutes } from './alerta_operacional_routes.js';
import { notificacoesCronRoutes } from './notificacoes_cron_routes.js';
import { whatsappRoutes } from './whatsapp_routes.js';

const notificacoesRoutes = Router();

notificacoesRoutes.use(authenticate);
notificacoesRoutes.use('/whatsapp', whatsappRoutes);
notificacoesRoutes.use('/alertas/operacionais', alertaOperacionalRoutes);
notificacoesRoutes.use('/alertas/financeiros', alertaFinanceiroRoutes);
notificacoesRoutes.use('/cron', notificacoesCronRoutes);

export { notificacoesRoutes };
