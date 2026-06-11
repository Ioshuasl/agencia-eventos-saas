import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateChecklistDiarioInput,
  UpdateChecklistDiarioInput,
  UserChecklistDiarioAttributes,
} from '../interfaces/user_checklist_diario_interface.js';
import { userChecklistDiarioRepository } from '../repositories/user_checklist_diario_repository.js';
import type { ListChecklistDiarioQuerySchema } from '../schemas/user_checklist_diario_schema.js';

function hasPermission(permissions: string[], required: string): boolean {
  return permissions.includes('*') || permissions.includes(required);
}

export class UserChecklistDiarioService {
  async create(
    userId: number,
    data: CreateChecklistDiarioInput,
  ): Promise<UserChecklistDiarioAttributes> {
    return userChecklistDiarioRepository.create(userId, data);
  }

  async findById(
    id: number,
    actorId: number,
    permissions: string[],
  ): Promise<UserChecklistDiarioAttributes> {
    const item = await userChecklistDiarioRepository.findById(id);
    if (!item) {
      throw new AppError(404, 'Item de checklist não encontrado');
    }
    this.assertCanAccess(item.user_id, actorId, permissions);
    return item;
  }

  async list(
    query: ListChecklistDiarioQuerySchema,
    actorId: number,
    permissions: string[],
  ): Promise<PaginatedResult<UserChecklistDiarioAttributes>> {
    const targetUserId = query.user_id ?? actorId;
    if (targetUserId !== actorId && !hasPermission(permissions, 'users:read')) {
      throw new AppError(403, 'Sem permissão para consultar checklist de outro usuário');
    }

    const pagination = parsePagination(query);
    const { rows, count } = await userChecklistDiarioRepository.findAndCountAll(
      {
        user_id: targetUserId,
        data: query.data,
        concluido: query.concluido,
      },
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async update(
    id: number,
    data: UpdateChecklistDiarioInput,
    actorId: number,
    permissions: string[],
  ): Promise<UserChecklistDiarioAttributes> {
    const current = await userChecklistDiarioRepository.findById(id);
    if (!current) {
      throw new AppError(404, 'Item de checklist não encontrado');
    }
    this.assertCanModify(current.user_id, actorId, permissions);

    const updated = await userChecklistDiarioRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Item de checklist não encontrado');
    }
    return updated;
  }

  async delete(id: number, actorId: number, permissions: string[]): Promise<void> {
    const item = await userChecklistDiarioRepository.findById(id);
    if (!item) {
      throw new AppError(404, 'Item de checklist não encontrado');
    }
    this.assertCanModify(item.user_id, actorId, permissions);

    const deleted = await userChecklistDiarioRepository.delete(id);
    if (!deleted) {
      throw new AppError(404, 'Item de checklist não encontrado');
    }
  }

  private assertCanAccess(ownerId: number, actorId: number, permissions: string[]): void {
    if (ownerId === actorId) return;
    if (hasPermission(permissions, 'users:read')) return;
    throw new AppError(403, 'Sem permissão para acessar este item');
  }

  private assertCanModify(ownerId: number, actorId: number, permissions: string[]): void {
    if (ownerId === actorId) return;
    if (hasPermission(permissions, 'users:write')) return;
    throw new AppError(403, 'Sem permissão para alterar checklist de outro usuário');
  }
}

export const userChecklistDiarioService = new UserChecklistDiarioService();
