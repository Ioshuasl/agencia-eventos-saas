import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateFuncaoInput,
  FuncaoAttributes,
  ListFuncoesFilters,
  UpdateFuncaoInput,
} from '../interfaces/funcao_interface.js';
import { funcaoRepository } from '../repositories/funcao_repository.js';
import type { ListFuncoesQuerySchema } from '../schemas/funcao_schema.js';

export class FuncaoService {
  async create(data: CreateFuncaoInput): Promise<FuncaoAttributes> {
    await this.assertNomeAvailable(data.nome);
    return funcaoRepository.create(data);
  }

  async findById(id: number): Promise<FuncaoAttributes> {
    const funcao = await funcaoRepository.findById(id);
    if (!funcao) {
      throw new AppError(404, 'Função não encontrada');
    }
    return funcao;
  }

  async list(query: ListFuncoesQuerySchema): Promise<PaginatedResult<FuncaoAttributes>> {
    const pagination = parsePagination(query);
    const filters: ListFuncoesFilters = { search: query.q };

    const { rows, count } = await funcaoRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdateFuncaoInput): Promise<FuncaoAttributes> {
    if (data.nome !== undefined) {
      await this.assertNomeAvailable(data.nome, id);
    }

    const updated = await funcaoRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Função não encontrada');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    const funcao = await funcaoRepository.findById(id);
    if (!funcao) {
      throw new AppError(404, 'Função não encontrada');
    }

    const linked = await funcaoRepository.countLinkedMembros(id);
    if (linked > 0) {
      throw new AppError(
        409,
        'Função vinculada a membros — remova o vínculo antes de excluir',
      );
    }

    await funcaoRepository.delete(id);
  }

  private async assertNomeAvailable(nome: string, excludeId?: number): Promise<void> {
    const existing = await funcaoRepository.findByNome(nome, excludeId);
    if (existing) {
      throw new AppError(409, 'Já existe uma função com este nome');
    }
  }
}

export const funcaoService = new FuncaoService();
