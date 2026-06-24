import type { AlertaCronRunOptions } from '../interfaces/notificacoes_cron_interface.js';
import { alertaOperacionalService } from '../services/alerta_operacional_service.js';

/** A cada 6 horas — orquestrado por notificacoes_cron.ts (NTF-04). */
export const ALERTA_OPERACIONAL_CRON_SCHEDULE = '0 */6 * * *';

export async function runAlertaOperacionalCron(options: AlertaCronRunOptions = {}): Promise<void> {
  const { pendencias } = await alertaOperacionalService.listPendencias();

  if (pendencias.length === 0) {
    return;
  }

  const telefone = options.telefone_destino?.trim();
  const dryRun = options.dry_run ?? !telefone;

  await alertaOperacionalService.executarAlertas({
    dry_run: dryRun,
    telefone_destino: telefone,
  });
}
