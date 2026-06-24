import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { checklistController } from '../controllers/checklist_controller.js';

const checklistItemActionRoutes = Router();

checklistItemActionRoutes.use(authenticate);

checklistItemActionRoutes.patch(
  '/:id/concluir',
  authorize('checklist:write'),
  checklistController.concluirItem,
);

checklistItemActionRoutes.patch(
  '/:id/reabrir',
  authorize('checklist:write'),
  checklistController.reabrirItem,
);

export { checklistItemActionRoutes };
