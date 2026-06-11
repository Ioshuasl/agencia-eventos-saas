import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateMembroTagInput,
  ListMembroTagsFilters,
  MembroTagAttributes,
} from '../interfaces/membro_tag_interface.js';
import { membroTagRepository } from '../repositories/membro_tag_repository.js';
import type { ListMembroTagsQuerySchema } from '../schemas/membro_tag_schema.js';

export class MembroTagService {
  async create(data: CreateMembroTagInput): Promise<MembroTagAttributes> {
    await this.assertNomeAvailable(data.nome);
    return membroTagRepository.create(data);
  }

  async findById(id: number): Promise<MembroTagAttributes> {
    const tag = await membroTagRepository.findById(id);
    if (!tag) {
      throw new AppError(404, 'Tag não encontrada');
    }
    return tag;
  }

  async list(query: ListMembroTagsQuerySchema): Promise<PaginatedResult<MembroTagAttributes>> {
    const pagination = parsePagination(query);
    const filters: ListMembroTagsFilters = { search: query.q };

    const { rows, count } = await membroTagRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async assertAllExist(tagIds: number[]): Promise<MembroTagAttributes[]> {
    if (tagIds.length === 0) return [];

    const uniqueIds = [...new Set(tagIds)];
    const tags = await membroTagRepository.findAllByIds(uniqueIds);
    if (tags.length !== uniqueIds.length) {
      throw new AppError(404, 'Uma ou mais tags não foram encontradas');
    }
    return tags;
  }

  private async assertNomeAvailable(nome: string, excludeId?: number): Promise<void> {
    const existing = await membroTagRepository.findByNome(nome, excludeId);
    if (existing) {
      throw new AppError(409, 'Já existe uma tag com este nome');
    }
  }
}

export const membroTagService = new MembroTagService();
