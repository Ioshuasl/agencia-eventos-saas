import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import { orcamentosPublic } from '../../orcamentos/orcamentos_public.js';
import type {
  PortalClienteEventoItem,
  PortalClienteListQuery,
  PortalClienteOrcamentoItem,
  PortalClienteOrcamentosQuery,
  PortalClienteParcelaItem,
} from '../interfaces/portal_cliente_interface.js';

export class PortalClienteService {
  /** RF074 — orçamentos do cliente vinculado ao escopo. */
  async listOrcamentos(
    clienteId: number,
    query: PortalClienteOrcamentosQuery,
  ): Promise<PaginatedResult<PortalClienteOrcamentoItem>> {
    return orcamentosPublic.list({
      page: query.page,
      limit: query.limit,
      cliente_id: clienteId,
      status: query.status,
    });
  }

  /** RF075 — eventos derivados de orçamentos aprovados do cliente (via orcamento.cliente_id). */
  async listEventos(
    clienteId: number,
    query: PortalClienteListQuery,
  ): Promise<PaginatedResult<PortalClienteEventoItem>> {
    const pagination = parsePagination(query as Record<string, unknown>);
    const { rows, count } = await eventosPublic.listByClienteId(
      clienteId,
      pagination.offset,
      pagination.limit,
    );
    return buildPaginatedResult(rows, count, pagination);
  }

  /** RF076 — receitas e parcelas do cliente (somente leitura). */
  async listParcelas(
    clienteId: number,
    query: PortalClienteListQuery,
  ): Promise<PaginatedResult<PortalClienteParcelaItem>> {
    return financeiroPublic.listReceitas({
      page: query.page,
      limit: query.limit,
      cliente_id: clienteId,
    });
  }
}

export const portalClienteService = new PortalClienteService();
