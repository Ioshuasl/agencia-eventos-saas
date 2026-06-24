export type AlertaOperacionalTipoPendencia =
  | 'diaria_sem_saida'
  | 'diaria_pontos_incompletos'
  | 'checklist_itens_pendentes';

export interface AlertaOperacionalPendenciaDiaria {
  tipo: 'diaria_sem_saida' | 'diaria_pontos_incompletos';
  evento_id: number;
  evento_nome: string;
  diaria_id: number;
  motivo: string;
}

export interface AlertaOperacionalPendenciaChecklist {
  tipo: 'checklist_itens_pendentes';
  evento_id: number;
  evento_nome: string;
  checklist_id: number;
  checklist_nome: string;
  pendentes: number;
}

export type AlertaOperacionalPendencia =
  | AlertaOperacionalPendenciaDiaria
  | AlertaOperacionalPendenciaChecklist;

export interface AlertaOperacionalListResult {
  pendencias: AlertaOperacionalPendencia[];
  total_eventos_analisados: number;
}

export interface AlertaOperacionalExecutarOptions {
  dry_run?: boolean;
  telefone_destino?: string;
}

export interface AlertaOperacionalAlertaEnviado {
  telefone: string;
  mensagem: string;
  enviado: boolean;
}

export interface AlertaOperacionalExecutarResult {
  pendencias: AlertaOperacionalPendencia[];
  alertas_enviados: AlertaOperacionalAlertaEnviado[];
  dry_run: boolean;
}
