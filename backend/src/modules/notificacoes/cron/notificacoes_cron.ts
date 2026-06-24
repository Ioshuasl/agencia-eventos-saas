import cron, { type ScheduledTask } from 'node-cron';

import { AppError } from '../../../shared/utils/app_error.js';
import type {
  NotificacoesCronExecutarResult,
  NotificacoesCronJobId,
  NotificacoesCronJobRunLog,
  NotificacoesCronStatus,
} from '../interfaces/notificacoes_cron_interface.js';
import {
  ALERTA_FINANCEIRO_CRON_SCHEDULE,
  runAlertaFinanceiroCron,
} from './alerta_financeiro_cron.js';
import {
  ALERTA_OPERACIONAL_CRON_SCHEDULE,
  runAlertaOperacionalCron,
} from './alerta_operacional_cron.js';

const lastRuns: Record<NotificacoesCronJobId, NotificacoesCronJobRunLog | null> = {
  operacional: null,
  financeiro: null,
};

const tasks: Partial<Record<NotificacoesCronJobId, ScheduledTask>> = {};
let registered = false;

export function getNotificacoesCronTelefone(): string | null {
  const telefone = process.env.NOTIFICACOES_CRON_TELEFONE?.trim();
  if (!telefone || telefone.length < 10) {
    return null;
  }
  return telefone;
}

async function executeJob(
  jobId: NotificacoesCronJobId,
  dryRunOverride?: boolean,
): Promise<NotificacoesCronJobRunLog> {
  const telefone = getNotificacoesCronTelefone();
  const dryRun = dryRunOverride ?? !telefone;

  const runLog: NotificacoesCronJobRunLog = {
    started_at: new Date().toISOString(),
    finished_at: null,
    success: null,
    dry_run: dryRun,
    telefone_configurado: Boolean(telefone),
  };

  if (!telefone && dryRun) {
    runLog.skip_motivo =
      'NOTIFICACOES_CRON_TELEFONE ausente — execução em dry_run (sem envio WhatsApp)';
  }

  const telefoneLog = telefone ? ` telefone=***${telefone.slice(-4)}` : '';
  console.log(
    `[cron:notificacoes:${jobId}] início — dry_run=${dryRun}${telefoneLog}${runLog.skip_motivo ? ` — ${runLog.skip_motivo}` : ''}`,
  );

  try {
    const options = { dry_run: dryRun, telefone_destino: telefone ?? undefined };

    if (jobId === 'operacional') {
      await runAlertaOperacionalCron(options);
    } else {
      await runAlertaFinanceiroCron(options);
    }

    runLog.finished_at = new Date().toISOString();
    runLog.success = true;
    console.log(`[cron:notificacoes:${jobId}] concluído — dry_run=${dryRun}`);
  } catch (error) {
    runLog.finished_at = new Date().toISOString();
    runLog.success = false;
    runLog.error = error instanceof Error ? error.message : String(error);
    console.error(`[cron:notificacoes:${jobId}] erro:`, error);
  }

  lastRuns[jobId] = runLog;
  return runLog;
}

export function registerNotificacoesCronJobs(): void {
  if (registered) {
    return;
  }

  const telefone = getNotificacoesCronTelefone();
  if (!telefone) {
    console.warn(
      '[cron:notificacoes] NOTIFICACOES_CRON_TELEFONE não definido — jobs agendados em dry_run (sem envio WhatsApp)',
    );
  } else {
    console.log(
      '[cron:notificacoes] NOTIFICACOES_CRON_TELEFONE configurado — jobs enviarão alertas reais',
    );
  }

  tasks.operacional = cron.schedule(ALERTA_OPERACIONAL_CRON_SCHEDULE, () => {
    void executeJob('operacional');
  });

  tasks.financeiro = cron.schedule(ALERTA_FINANCEIRO_CRON_SCHEDULE, () => {
    void executeJob('financeiro');
  });

  registered = true;
  console.log(
    `[cron:notificacoes] jobs registrados: operacional (${ALERTA_OPERACIONAL_CRON_SCHEDULE}), financeiro (${ALERTA_FINANCEIRO_CRON_SCHEDULE})`,
  );
}

export function getNotificacoesCronStatus(): NotificacoesCronStatus {
  const telefoneConfigurado = Boolean(getNotificacoesCronTelefone());

  return {
    telefone_env_configurado: telefoneConfigurado,
    envio_ativo: telefoneConfigurado,
    jobs: [
      {
        id: 'operacional',
        schedule: ALERTA_OPERACIONAL_CRON_SCHEDULE,
        registered: Boolean(tasks.operacional),
        last_run: lastRuns.operacional,
      },
      {
        id: 'financeiro',
        schedule: ALERTA_FINANCEIRO_CRON_SCHEDULE,
        registered: Boolean(tasks.financeiro),
        last_run: lastRuns.financeiro,
      },
    ],
  };
}

export async function executarNotificacoesCronManual(input: {
  job: 'operacional' | 'financeiro' | 'todos';
  dry_run?: boolean;
}): Promise<NotificacoesCronExecutarResult> {
  const dryRun = input.dry_run ?? true;

  if (!dryRun && !getNotificacoesCronTelefone()) {
    throw new AppError(
      400,
      'NOTIFICACOES_CRON_TELEFONE não configurado — use dry_run=true ou defina a variável de ambiente',
    );
  }

  const jobIds: NotificacoesCronJobId[] =
    input.job === 'todos' ? ['operacional', 'financeiro'] : [input.job];

  const jobs = [];
  for (const jobId of jobIds) {
    jobs.push({ id: jobId, run: await executeJob(jobId, dryRun) });
  }

  return { dry_run: dryRun, jobs };
}
