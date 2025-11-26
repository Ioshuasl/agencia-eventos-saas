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
    // Como o método getEscalaDoDia que criamos recebe (req, res) e retorna a resposta,
    // apenas repassamos a execução para ele.
    return DashboardController.getEscalaDoDia(req, res);
  }
);

export default dashboardRoutes;