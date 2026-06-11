import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreatePermissionInput,
  PermissionAttributes,
  UpdatePermissionInput,
} from '../interfaces/permission_interface.js';
import { permissionRepository } from '../repositories/permission_repository.js';
import type { ListPermissionsQuerySchema } from '../schemas/permission_schema.js';

export class PermissionService {
  async create(data: CreatePermissionInput): Promise<PermissionAttributes> {
    await this.assertNomeAvailable(data.nome);
    return permissionRepository.create(data);
  }

  async findById(id: number): Promise<PermissionAttributes> {
    const permission = await permissionRepository.findById(id);
    if (!permission) {
      throw new AppError(404, 'Permission não encontrada');
    }
    return permission;
  }

  async list(query: ListPermissionsQuerySchema): Promise<PaginatedResult<PermissionAttributes>> {
    const pagination = parsePagination(query);
    const { rows, count } = await permissionRepository.findAndCountAll(
      { search: query.q },
      pagination.offset,
      pagination.limit,
    );
    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdatePermissionInput): Promise<PermissionAttributes> {
    if (data.nome !== undefined) {
      await this.assertNomeAvailable(data.nome, id);
    }

    const updated = await permissionRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Permission não encontrada');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    const permission = await permissionRepository.findById(id);
    if (!permission) {
      throw new AppError(404, 'Permission não encontrada');
    }

    const linked = await permissionRepository.countLinkedRoles(id);
    if (linked > 0) {
      throw new AppError(409, 'Permission vinculada a roles — remova o vínculo antes de excluir');
    }

    await permissionRepository.delete(id);
  }

  private async assertNomeAvailable(nome: string, excludeId?: number): Promise<void> {
    const existing = await permissionRepository.findByNome(nome, excludeId);
    if (existing) {
      throw new AppError(409, 'Já existe uma permission com este nome');
    }
  }
}

export const permissionService = new PermissionService();
