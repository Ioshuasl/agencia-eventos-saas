import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { eventoRepository } from '../../eventos/repositories/evento_repository.js';
import { fornecedorRepository } from '../../fornecedores/repositories/fornecedor_repository.js';
import { membroRepository } from '../../equipe/repositories/membro_repository.js';
import { DESPESA_STATUS, DESPESA_TIPO } from '../enum/index.js';
import type {
  CreateDespesaInput,
  DespesaPublic,
  ListDespesasFilters,
  UpdateDespesaInput,
} from '../interfaces/despesa_interface.js';
import { despesaRepository } from '../repositories/despesa_repository.js';
import type {
  CreateDespesaSchema,
  ListDespesasQuerySchema,
  UpdateDespesaSchema,
} from '../schemas/despesa_schema.js';

export class DespesaService {
  async create(data: CreateDespesaSchema): Promise<DespesaPublic> {
    await this.assertVinculosValidos(data);

    const input: CreateDespesaInput = {
      evento_id: data.evento_id ?? null,
      tipo: data.tipo,
      descricao: data.descricao,
      valor: data.valor,
      categoria_id: data.categoria_id,
      comprovante_url: data.comprovante_url,
      membro_id: data.membro_id ?? null,
      fornecedor_id: data.fornecedor_id ?? null,
    };

    return sequelize.transaction((transaction) => despesaRepository.create(input, transaction));
  }

  async list(query: ListDespesasQuerySchema): Promise<PaginatedResult<DespesaPublic>> {
    const pagination = parsePagination(query);
    const filters: ListDespesasFilters = {
      evento_id: query.evento_id,
      tipo: query.tipo,
      status: query.status,
      membro_id: query.membro_id,
      fornecedor_id: query.fornecedor_id,
    };

    const { rows, count } = await despesaRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<DespesaPublic> {
    const despesa = await despesaRepository.findById(id);
    if (!despesa) {
      throw new AppError(404, 'Despesa não encontrada');
    }
    return despesa;
  }

  async update(id: number, data: UpdateDespesaSchema): Promise<DespesaPublic> {
    const current = await this.findById(id);
    this.assertEditable(current);

    if (data.status === DESPESA_STATUS.CANCELADA) {
      throw new AppError(400, 'Use PATCH /despesas/:id/cancelar para cancelar');
    }

    const updated = await sequelize.transaction((transaction) =>
      despesaRepository.update(id, data as UpdateDespesaInput, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return updated;
  }

  async cancelar(id: number): Promise<DespesaPublic> {
    const current = await this.findById(id);
    if (current.status === DESPESA_STATUS.CANCELADA) {
      return current;
    }
    if (current.status === DESPESA_STATUS.PAGA) {
      throw new AppError(409, 'Despesa paga não pode ser cancelada');
    }

    const updated = await sequelize.transaction((transaction) =>
      despesaRepository.setStatus(id, DESPESA_STATUS.CANCELADA, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return updated;
  }

  async pagar(id: number): Promise<DespesaPublic> {
    const current = await this.findById(id);
    if (current.status === DESPESA_STATUS.CANCELADA) {
      throw new AppError(409, 'Despesa cancelada não pode ser paga');
    }
    if (current.status === DESPESA_STATUS.PAGA) {
      return current;
    }

    const updated = await sequelize.transaction((transaction) =>
      despesaRepository.setStatus(id, DESPESA_STATUS.PAGA, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Despesa não encontrada');
    }

    return updated;
  }

  private assertEditable(despesa: DespesaPublic): void {
    if (despesa.status === DESPESA_STATUS.CANCELADA) {
      throw new AppError(409, 'Despesa cancelada não pode ser alterada');
    }
    if (despesa.status === DESPESA_STATUS.PAGA) {
      throw new AppError(409, 'Despesa paga não pode ser alterada');
    }
  }

  private async assertVinculosValidos(data: CreateDespesaSchema): Promise<void> {
    if (data.evento_id != null) {
      const evento = await eventoRepository.findById(data.evento_id);
      if (!evento) {
        throw new AppError(404, 'Evento não encontrado');
      }
    }

    if (data.membro_id != null) {
      const membro = await membroRepository.findById(data.membro_id);
      if (!membro) {
        throw new AppError(404, 'Membro não encontrado');
      }
    }

    if (data.fornecedor_id != null) {
      const fornecedor = await fornecedorRepository.findById(data.fornecedor_id);
      if (!fornecedor) {
        throw new AppError(404, 'Fornecedor não encontrado');
      }
    }

    if (data.tipo === DESPESA_TIPO.RECORRENTE && data.evento_id != null) {
      throw new AppError(409, 'Despesas recorrentes não devem ter evento_id nesta fatia');
    }
  }
}

export const despesaService = new DespesaService();
