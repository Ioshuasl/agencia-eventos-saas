import { parsePagination } from '../../../shared/utils/pagination.js';
import type {
  ListMovimentacoesFilters,
  MovimentacaoItem,
  MovimentacaoListResponse,
} from '../interfaces/movimentacao_interface.js';
import { movimentacaoRepository } from '../repositories/movimentacao_repository.js';
import type { ListMovimentacoesQuerySchema } from '../schemas/movimentacao_schema.js';

export class MovimentacaoQueryService {
  async list(query: ListMovimentacoesQuerySchema): Promise<MovimentacaoListResponse> {
    const pagination = parsePagination(query);

    const filters = {
      data_inicio: query.data_inicio,
      data_fim: query.data_fim,
      evento_id: query.evento_id,
      tipo: query.tipo,
      status: query.status,
    };

    const { items, total, totais } = await movimentacaoRepository.list(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return {
      items,
      total,
      page: pagination.page,
      limit: pagination.limit,
      totais,
    };
  }

  async listAllForExport(filters: ListMovimentacoesFilters): Promise<MovimentacaoItem[]> {
    return movimentacaoRepository.listAll(filters);
  }
}

export const movimentacaoQueryService = new MovimentacaoQueryService();
