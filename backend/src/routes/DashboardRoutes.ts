import { Router } from 'express';
import DashboardController from '../controller/Dashboard/DashboardController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
// Não precisamos de validação Schema aqui pois o controller valida a query 'data' manualmente,
// mas você pode criar um DashboardSchema se preferir padronizar.

const dashboardRoutes = Router();

dashboardRoutes.get(
  '/dashboard/escala-do-dia',
  authenticateToken,
  async (req, res) => {
    return DashboardController.getEscalaDoDia(req, res);
  }
);

// Exemplo de uso: GET /dashboard/financeiro-futuro?data=2023-11-29
dashboardRoutes.get(
  '/dashboard/financeiro-futuro',
  authenticateToken,
  async (req, res) => {
    return DashboardController.getLancamentosPorVencimento(req, res);
  }
);

dashboardRoutes.get(
  '/dashboard/financeiro-dia',
  authenticateToken,
  async (req, res) => {
    return DashboardController.getLancamentosDoDia(req, res);
  }
);

export default dashboardRoutes;