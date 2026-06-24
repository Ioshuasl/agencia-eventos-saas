import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import type {
  PortalFornecedorAvaliacaoItem,
  PortalFornecedorEventoDetail,
  PortalFornecedorEventoItem,
  PortalFornecedorListQuery,
} from '../interfaces/portal_fornecedor_interface.js';

export class PortalFornecedorService {
  /** RF079 — eventos em que o fornecedor está alocado em `evento_fornecedores`. */
  async listEventos(
    fornecedorId: number,
    query: PortalFornecedorListQuery,
  ): Promise<PaginatedResult<PortalFornecedorEventoItem>> {
    const pagination = parsePagination(query as Record<string, unknown>);
    const { rows, count } = await eventosPublic.listParticipacoesByFornecedorIdPaginated(
      fornecedorId,
      pagination.offset,
      pagination.limit,
    );
    return buildPaginatedResult(rows, count, pagination);
  }

  /** RF079 — detalhe do evento com escopo, custos e rotas do vínculo. */
  async getEventoById(
    fornecedorId: number,
    eventoId: number,
  ): Promise<PortalFornecedorEventoDetail> {
    const { evento, participacao } = await eventosPublic.getParticipacaoByFornecedorAndEvento(
      fornecedorId,
      eventoId,
    );

    return {
      evento: {
        id: evento.id,
        nome: evento.nome,
        descricao: evento.descricao,
        data_inicio: evento.data_inicio,
        data_fim: evento.data_fim,
        status: evento.status,
      },
      participacao,
    };
  }

  /** RF080 — avaliações recebidas pelo fornecedor (somente leitura). */
  async listAvaliacoes(
    fornecedorId: number,
    query: PortalFornecedorListQuery,
  ): Promise<PaginatedResult<PortalFornecedorAvaliacaoItem>> {
    const pagination = parsePagination(query as Record<string, unknown>);
    const avaliacoes = await fornecedoresPublic.listAvaliacoes(fornecedorId);
    const rows = avaliacoes.slice(pagination.offset, pagination.offset + pagination.limit);
    return buildPaginatedResult(rows, avaliacoes.length, pagination);
  }
}

export const portalFornecedorService = new PortalFornecedorService();
