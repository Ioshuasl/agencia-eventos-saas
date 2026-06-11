import { Router } from 'express';
import { authController } from '../controllers/auth_controller.js';

const authRoutes = Router();

authRoutes.post('/login', authController.login);

export { authRoutes };
