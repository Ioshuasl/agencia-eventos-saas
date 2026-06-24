import type {
  EventoFornecedorAttributes,
  EventoFornecedorParticipacaoResumo,
} from '../../eventos/eventos_public.js';
import type { FornecedorAvaliacaoAttributes } from '../../fornecedores/fornecedores_public.js';

/** Query paginada comum às listagens read-only do portal fornecedor. */
export interface PortalFornecedorListQuery {
  page?: number;
  limit?: number;
}

/** Item da listagem de eventos alocados ao fornecedor (RF079). */
export type PortalFornecedorEventoItem = EventoFornecedorParticipacaoResumo;

/** Resumo do evento exposto no detalhe do portal fornecedor (sem cliente_id). */
export interface PortalFornecedorEventoResumo {
  id: number;
  nome: string;
  descricao: string | null;
  data_inicio: Date;
  data_fim: Date;
  status: string;
}

/** Detalhe de evento com escopo/custos/rotas do vínculo (RF079). */
export interface PortalFornecedorEventoDetail {
  evento: PortalFornecedorEventoResumo;
  participacao: EventoFornecedorAttributes;
}

export type PortalFornecedorAvaliacaoItem = FornecedorAvaliacaoAttributes;
