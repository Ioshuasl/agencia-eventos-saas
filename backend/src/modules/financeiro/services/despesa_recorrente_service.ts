import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateDespesaRecorrenteInput,
  DespesaRecorrenteAttributes,
  ListDespesasRecorrentesFilters,
  UpdateDespesaRecorrenteInput,
} from '../interfaces/despesa_recorrente_interface.js';
import { despesaRecorrenteRepository } from '../repositories/despesa_recorrente_repository.js';
import type {
  CreateDespesaRecorrenteSchema,
  ListDespesasRecorrentesQuerySchema,
  UpdateDespesaRecorrenteSchema,
} from '../schemas/despesa_recorrente_schema.js';

export class DespesaRecorrenteService {
  async create(data: CreateDespesaRecorrenteSchema): Promise<DespesaRecorrenteAttributes> {
    const input: CreateDespesaRecorrenteInput = {
      descricao: data.descricao,
      valor: data.valor,
      periodicidade: data.periodicidade,
    };

    return sequelize.transaction((transaction) =>
      despesaRecorrenteRepository.create(input, transaction),
    );
  }

  async list(
    query: ListDespesasRecorrentesQuerySchema,
  ): Promise<PaginatedResult<DespesaRecorrenteAttributes>> {
    const pagination = parsePagination(query);
    const filters: ListDespesasRecorrentesFilters = {
      periodicidade: query.periodicidade,
      search: query.q,
    };

    const { rows, count } = await despesaRecorrenteRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<DespesaRecorrenteAttributes> {
    const despesa = await despesaRecorrenteRepository.findById(id);
    if (!despesa) {
      throw new AppError(404, 'Despesa recorrente não encontrada');
    }
    return despesa;
  }

  async update(
    id: number,
    data: UpdateDespesaRecorrenteSchema,
  ): Promise<DespesaRecorrenteAttributes> {
    await this.findById(id);

    const input: UpdateDespesaRecorrenteInput = {
      descricao: data.descricao,
      valor: data.valor,
      periodicidade: data.periodicidade,
    };

    const updated = await sequelize.transaction((transaction) =>
      despesaRecorrenteRepository.update(id, input, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa recorrente não encontrada');
    }

    return updated;
  }

  async delete(id: number): Promise<void> {
    await this.findById(id);

    const deleted = await sequelize.transaction((transaction) =>
      despesaRecorrenteRepository.delete(id, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Despesa recorrente não encontrada');
    }
  }
}

export const despesaRecorrenteService = new DespesaRecorrenteService();
