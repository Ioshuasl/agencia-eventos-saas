import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { formTemplateController } from '../controllers/form_template_controller.js';
import { formVersionRoutes } from './form_version_routes.js';

const formTemplateRoutes = Router();

formTemplateRoutes.use(authenticate);

formTemplateRoutes.use('/:templateId/versoes', formVersionRoutes);

formTemplateRoutes.get('/', authorize('formularios:read'), formTemplateController.list);
formTemplateRoutes.post('/:id/duplicar', authorize('formularios:write'), formTemplateController.duplicar);
formTemplateRoutes.post('/:id/instanciar', authorize('formularios:write'), formTemplateController.instanciar);
formTemplateRoutes.get('/:id', authorize('formularios:read'), formTemplateController.getById);
formTemplateRoutes.post('/', authorize('formularios:write'), formTemplateController.create);
formTemplateRoutes.put('/:id', authorize('formularios:write'), formTemplateController.update);
formTemplateRoutes.delete('/:id', authorize('formularios:write'), formTemplateController.remove);

export { formTemplateRoutes };
