import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CargoAttributes,
  CreateCargoInput,
  ListCargosFilters,
  UpdateCargoInput,
} from '../interfaces/cargo_interface.js';
import { cargoRepository } from '../repositories/cargo_repository.js';
import type { ListCargosQuerySchema } from '../schemas/cargo_schema.js';

export class CargoService {
  async create(data: CreateCargoInput): Promise<CargoAttributes> {
    await this.assertNomeAvailable(data.nome);
    return cargoRepository.create(data);
  }

  async findById(id: number): Promise<CargoAttributes> {
    const cargo = await cargoRepository.findById(id);
    if (!cargo) {
      throw new AppError(404, 'Cargo não encontrado');
    }
    return cargo;
  }

  async list(query: ListCargosQuerySchema): Promise<PaginatedResult<CargoAttributes>> {
    const pagination = parsePagination(query);
    const filters: ListCargosFilters = { search: query.q };

    const { rows, count } = await cargoRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdateCargoInput): Promise<CargoAttributes> {
    if (data.nome !== undefined) {
      await this.assertNomeAvailable(data.nome, id);
    }

    const updated = await cargoRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Cargo não encontrado');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    const cargo = await cargoRepository.findById(id);
    if (!cargo) {
      throw new AppError(404, 'Cargo não encontrado');
    }

    const linked = await cargoRepository.countLinkedAdmins(id);
    if (linked > 0) {
      throw new AppError(409, 'Cargo vinculado a usuários admin — remova o vínculo antes de excluir');
    }

    await cargoRepository.delete(id);
  }

  private async assertNomeAvailable(nome: string, excludeId?: number): Promise<void> {
    const existing = await cargoRepository.findByNome(nome, excludeId);
    if (existing) {
      throw new AppError(409, 'Já existe um cargo com este nome');
    }
  }
}

export const cargoService = new CargoService();
