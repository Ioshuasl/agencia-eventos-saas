import type { EventoListItem } from '../../eventos/eventos_public.js';
import type { ReceitaPublic } from '../../financeiro/financeiro_public.js';
import type { OrcamentoListItem, OrcamentoStatus } from '../../orcamentos/orcamentos_public.js';

/** Query paginada comum às listagens read-only do portal cliente. */
export interface PortalClienteListQuery {
  page?: number;
  limit?: number;
}

/** Query da listagem de orçamentos no portal cliente (RF074). */
export interface PortalClienteOrcamentosQuery extends PortalClienteListQuery {
  status?: OrcamentoStatus;
}

export type PortalClienteOrcamentoItem = OrcamentoListItem;
export type PortalClienteEventoItem = EventoListItem;
export type PortalClienteParcelaItem = ReceitaPublic;
