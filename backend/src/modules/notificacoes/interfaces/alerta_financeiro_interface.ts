import type {
  FinanceiroAlertaParcela,
  FinanceiroAlertaSaldoDevedor,
} from '../../financeiro/interfaces/financeiro_alerta_interface.js';

export type AlertaFinanceiroParcela = FinanceiroAlertaParcela;
export type AlertaFinanceiroSaldoDevedor = FinanceiroAlertaSaldoDevedor;

export interface AlertaFinanceiroResumo {
  total_parcelas: number;
  total_saldos: number;
  valor_total_parcelas: number;
  valor_total_saldos: number;
}

export interface AlertaFinanceiroListResult {
  alertas: {
    parcelas: AlertaFinanceiroParcela[];
    saldos_devedores: AlertaFinanceiroSaldoDevedor[];
  };
  resumo: AlertaFinanceiroResumo;
}

export interface AlertaFinanceiroExecutarOptions {
  dry_run?: boolean;
  telefone_destino?: string;
  dias_antecedencia?: number;
}

export interface AlertaFinanceiroAlertaEnviado {
  telefone: string;
  mensagem: string;
  enviado: boolean;
}

export interface AlertaFinanceiroExecutarResult extends AlertaFinanceiroListResult {
  alertas_enviados: AlertaFinanceiroAlertaEnviado[];
  dry_run: boolean;
}
