export type NotificacoesCronJobId = 'operacional' | 'financeiro';

export interface NotificacoesCronJobRunLog {
  started_at: string;
  finished_at: string | null;
  success: boolean | null;
  dry_run: boolean;
  telefone_configurado: boolean;
  skip_motivo?: string;
  error?: string;
}

export interface NotificacoesCronJobStatus {
  id: NotificacoesCronJobId;
  schedule: string;
  registered: boolean;
  last_run: NotificacoesCronJobRunLog | null;
}

export interface NotificacoesCronStatus {
  telefone_env_configurado: boolean;
  envio_ativo: boolean;
  jobs: NotificacoesCronJobStatus[];
}

export interface NotificacoesCronExecutarJobResult {
  id: NotificacoesCronJobId;
  run: NotificacoesCronJobRunLog;
}

export interface NotificacoesCronExecutarResult {
  dry_run: boolean;
  jobs: NotificacoesCronExecutarJobResult[];
}

export interface AlertaCronRunOptions {
  dry_run?: boolean;
  telefone_destino?: string;
}
