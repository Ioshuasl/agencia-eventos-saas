import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type { DashboardFinanceiroResponse } from '../interfaces/dashboard_interface.js';

export class DashboardFinanceiroService {
  async getResumo(): Promise<DashboardFinanceiroResponse> {
    return financeiroPublic.getResumoFinanceiro();
  }
}

export const dashboardFinanceiroService = new DashboardFinanceiroService();
