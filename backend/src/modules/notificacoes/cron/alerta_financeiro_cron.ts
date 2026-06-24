import type { AlertaCronRunOptions } from '../interfaces/notificacoes_cron_interface.js';
import { alertaFinanceiroService } from '../services/alerta_financeiro_service.js';

/** Diariamente às 08:00 — orquestrado por notificacoes_cron.ts (NTF-04). */
export const ALERTA_FINANCEIRO_CRON_SCHEDULE = '0 8 * * *';

export async function runAlertaFinanceiroCron(options: AlertaCronRunOptions = {}): Promise<void> {
  const { resumo } = await alertaFinanceiroService.listPendencias();

  if (resumo.total_parcelas + resumo.total_saldos === 0) {
    return;
  }

  const telefone = options.telefone_destino?.trim();
  const dryRun = options.dry_run ?? !telefone;

  await alertaFinanceiroService.executarAlertas({
    dry_run: dryRun,
    telefone_destino: telefone,
  });
}
