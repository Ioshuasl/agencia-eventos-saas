import { Router } from 'express';
import { authenticate } from '../../../shared/middlewares/authenticate_middleware.js';
import { authorize } from '../../../shared/middlewares/authorize_middleware.js';
import { pdfRelatorioController } from '../controllers/pdf_relatorio_controller.js';

const pdfRelatorioRoutes = Router();

pdfRelatorioRoutes.use(authenticate);

pdfRelatorioRoutes.post(
  '/pdf',
  authorize('relatorios:read'),
  pdfRelatorioController.export,
);

export { pdfRelatorioRoutes };
