import { eventosPublic } from '../../eventos/eventos_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type {
  DashboardKpisResponse,
  DashboardVolumeEventosMes,
} from '../interfaces/dashboard_interface.js';
import type { DashboardKpisQuerySchema } from '../schemas/dashboard_kpis_schema.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildVolumeEventosMes(
  dataInicio: string,
  dataFim: string,
  countsByMonth: Map<string, number>,
): DashboardVolumeEventosMes[] {
  const start = dataInicio.slice(0, 7);
  const end = dataFim.slice(0, 7);

  const months: string[] = [];
  let [year, month] = start.split('-').map(Number) as [number, number];
  const [endYear, endMonth] = end.split('-').map(Number) as [number, number];

  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return months.map((periodo) => ({
    periodo,
    total: countsByMonth.get(periodo) ?? 0,
  }));
}

export class DashboardKpisService {
  async getKpis(query: DashboardKpisQuerySchema): Promise<DashboardKpisResponse> {
    const { data_inicio, data_fim } = query;

    const [eventosPorStatus, countsByMonth, margens] = await Promise.all([
      eventosPublic.countByStatus(data_inicio, data_fim),
      eventosPublic.countByMonth(data_inicio, data_fim),
      financeiroPublic.getMargensPeriodo(data_inicio, data_fim),
    ]);

    const totalEventos = Object.values(eventosPorStatus).reduce((sum, count) => sum + count, 0);
    const margemMedia =
      totalEventos > 0 ? roundMoney(margens.margem_bruta / totalEventos) : null;

    return {
      periodo: { data_inicio, data_fim },
      volume_eventos_mes: buildVolumeEventosMes(data_inicio, data_fim, countsByMonth),
      eventos_por_status: eventosPorStatus,
      receita_total: margens.receitas_total,
      despesa_total: margens.despesas_total,
      margem_media: margemMedia,
    };
  }
}

export const dashboardKpisService = new DashboardKpisService();
