import { Router } from 'express';
import { exportacaoRoutes } from './exportacao_routes.js';
import { pdfRelatorioRoutes } from './pdf_relatorio_routes.js';
import { relatorioRoutes } from './relatorio_routes.js';

const relatoriosRoutes = Router();

relatoriosRoutes.use('/', relatorioRoutes);
relatoriosRoutes.use('/', exportacaoRoutes);
relatoriosRoutes.use('/', pdfRelatorioRoutes);

export { relatoriosRoutes };
