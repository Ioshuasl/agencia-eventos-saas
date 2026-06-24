import type { EventoBudgetResumo } from '../../eventos/interfaces/evento_budget_interface.js';
import type { DespesaPublic } from './despesa_interface.js';
import type { PagamentoMembroPublic } from './pagamento_membro_interface.js';
import type { ReceitaPublic } from './receita_interface.js';

export interface FinanceiroEventoResumo {
  id: number;
  nome: string;
  status: string;
  valor_previsto: number;
  valor_realizado: number;
}

export interface FinanceiroEventoTotais {
  receitas: number;
  despesas: number;
  pagamentos_saldo_pendente: number;
  margem: number;
}

export interface FinanceiroEventoConsolidado {
  evento_id: number;
  evento: FinanceiroEventoResumo;
  receitas: ReceitaPublic[];
  despesas: DespesaPublic[];
  pagamentos_membros: PagamentoMembroPublic[];
  budget: EventoBudgetResumo;
  totais: FinanceiroEventoTotais;
}
