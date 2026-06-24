import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';

import { checklistController } from '../controllers/checklist_controller.js';



const checklistItemRoutes = Router({ mergeParams: true });



checklistItemRoutes.use(authenticate);



checklistItemRoutes.get('/', authorize('checklist:read'), checklistController.listItens);

checklistItemRoutes.post('/', authorize('checklist:write'), checklistController.createItem);

checklistItemRoutes.get('/:itemId', authorize('checklist:read'), checklistController.getItemById);

checklistItemRoutes.put('/:itemId', authorize('checklist:write'), checklistController.updateItem);

checklistItemRoutes.delete('/:itemId', authorize('checklist:write'), checklistController.removeItem);



export { checklistItemRoutes };


