import { Router } from 'express';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { whatsappController } from '../controllers/whatsapp_controller.js';

const whatsappRoutes = Router();

whatsappRoutes.post('/enviar', authorize('notificacoes:write'), whatsappController.enviar);

export { whatsappRoutes };
