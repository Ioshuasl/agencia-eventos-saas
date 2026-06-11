import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateRoleInput,
  RolePublic,
  UpdateRoleInput,
  UserRolesResponse,
} from '../interfaces/role_interface.js';
import { permissionRepository } from '../repositories/permission_repository.js';
import { roleRepository } from '../repositories/role_repository.js';
import { userRepository } from '../repositories/user_repository.js';
import type { ListRolesQuerySchema } from '../schemas/role_schema.js';

export class RoleService {
  async create(data: CreateRoleInput): Promise<RolePublic> {
    await this.assertNomeAvailable(data.nome);
    return roleRepository.create(data);
  }

  async findById(id: number): Promise<RolePublic> {
    const role = await roleRepository.findById(id);
    if (!role) {
      throw new AppError(404, 'Role não encontrada');
    }
    return role;
  }

  async list(query: ListRolesQuerySchema): Promise<PaginatedResult<RolePublic>> {
    const pagination = parsePagination(query);
    const { rows, count } = await roleRepository.findAndCountAll(
      { search: query.q },
      pagination.offset,
      pagination.limit,
    );
    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdateRoleInput): Promise<RolePublic> {
    if (data.nome !== undefined) {
      await this.assertNomeAvailable(data.nome, id);
    }

    const updated = await roleRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Role não encontrada');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    const role = await roleRepository.findById(id);
    if (!role) {
      throw new AppError(404, 'Role não encontrada');
    }

    const linked = await roleRepository.countLinkedUsers(id);
    if (linked > 0) {
      throw new AppError(409, 'Role vinculada a usuários — remova o vínculo antes de excluir');
    }

    await roleRepository.delete(id);
  }

  async setPermissions(roleId: number, permissionIds: number[]): Promise<RolePublic> {
    const role = await roleRepository.findById(roleId);
    if (!role) {
      throw new AppError(404, 'Role não encontrada');
    }

    const uniqueIds = [...new Set(permissionIds)];
    const permissions = await permissionRepository.findByIds(uniqueIds);
    if (permissions.length !== uniqueIds.length) {
      throw new AppError(404, 'Uma ou mais permissions não encontradas');
    }

    const updated = await sequelize.transaction((transaction) =>
      roleRepository.setPermissions(roleId, uniqueIds, transaction),
    );
    if (!updated) {
      throw new AppError(404, 'Role não encontrada');
    }
    return updated;
  }

  async getUserRoles(userId: number): Promise<UserRolesResponse> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError(404, 'Usuário não encontrado');
    }

    const roles = await roleRepository.findRolesByUserId(userId);
    return { user_id: userId, roles };
  }

  async setUserRoles(userId: number, roleIds: number[]): Promise<UserRolesResponse> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError(404, 'Usuário não encontrado');
    }

    const uniqueIds = [...new Set(roleIds)];
    const roles = await roleRepository.findByIds(uniqueIds);
    if (roles.length !== uniqueIds.length) {
      throw new AppError(404, 'Uma ou mais roles não encontradas');
    }

    return sequelize.transaction((transaction) =>
      roleRepository.setUserRoles(userId, uniqueIds, transaction),
    );
  }

  private async assertNomeAvailable(nome: string, excludeId?: number): Promise<void> {
    const existing = await roleRepository.findByNome(nome, excludeId);
    if (existing) {
      throw new AppError(409, 'Já existe uma role com este nome');
    }
  }
}

export const roleService = new RoleService();
