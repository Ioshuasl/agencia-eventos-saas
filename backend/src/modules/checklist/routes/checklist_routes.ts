import { Router } from 'express';

import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';

import { authorize } from '../../../shared/middlewares/authorize_middleware.js';

import { checklistController } from '../controllers/checklist_controller.js';

import { checklistItemRoutes } from './checklist_item_routes.js';



const checklistRoutes = Router();



checklistRoutes.use(authenticate);



checklistRoutes.use('/:checklistId/itens', checklistItemRoutes);



checklistRoutes.get('/', authorize('checklist:read'), checklistController.list);

checklistRoutes.post('/', authorize('checklist:write'), checklistController.create);

checklistRoutes.get('/:id', authorize('checklist:read'), checklistController.getById);

checklistRoutes.put('/:id', authorize('checklist:write'), checklistController.update);

checklistRoutes.delete('/:id', authorize('checklist:write'), checklistController.remove);



export { checklistRoutes };


