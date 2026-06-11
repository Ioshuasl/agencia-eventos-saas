import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { userChecklistDiarioController } from '../controllers/user_checklist_diario_controller.js';

const userChecklistDiarioRoutes = Router();

userChecklistDiarioRoutes.use(authenticate);

userChecklistDiarioRoutes.get('/', userChecklistDiarioController.list);
userChecklistDiarioRoutes.get('/:id', userChecklistDiarioController.getById);
userChecklistDiarioRoutes.post('/', userChecklistDiarioController.create);
userChecklistDiarioRoutes.put('/:id', userChecklistDiarioController.update);
userChecklistDiarioRoutes.delete('/:id', userChecklistDiarioController.remove);

export { userChecklistDiarioRoutes };
