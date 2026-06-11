import type { OrcamentoListItem } from '../../orcamentos/interfaces/orcamento_interface.js';
import type { UserActivityLogUserSummary } from '../../users/interfaces/user_activity_log_interface.js';

/** Resumo de evento vinculado ao cliente (via orçamento) — populado quando EVT-01 estiver disponível. */
export interface ClienteHistoricoEventoResumo {
  id: number;
  orcamento_id: number;
  nome: string;
  status: string;
  data_inicio: string | null;
  data_fim: string | null;
}

export interface ClienteHistoricoAlteracaoCadastral {
  id: number;
  acao: string;
  entidade: 'clientes' | 'clientes_representantes';
  entidade_id: number | null;
  metadata: Record<string, unknown> | null;
  usuario: UserActivityLogUserSummary;
  ocorrido_em: Date;
}

export interface ClienteHistoricoPublic {
  cliente_id: number;
  orcamentos: OrcamentoListItem[];
  eventos: ClienteHistoricoEventoResumo[];
  alteracoes_cadastrais: ClienteHistoricoAlteracaoCadastral[];
}
