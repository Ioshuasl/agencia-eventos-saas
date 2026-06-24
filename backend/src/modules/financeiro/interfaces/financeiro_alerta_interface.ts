import type { ReceitaParcelaStatus } from '../enum/index.js';

export interface FinanceiroAlertaParcela {
  parcela_id: number;
  receita_id: number;
  evento_id: number;
  evento_nome: string | null;
  cliente_id: number;
  cliente_nome: string | null;
  valor: number;
  vencimento: string;
  status: ReceitaParcelaStatus;
}

export interface FinanceiroAlertaSaldoDevedor {
  pagamento_id: number;
  membro_id: number;
  membro_nome: string | null;
  evento_id: number;
  evento_nome: string | null;
  valor_total: number;
  valor_pago: number;
  saldo: number;
}
