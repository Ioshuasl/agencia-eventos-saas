import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateActivityLogInput,
  UserActivityLogPublic,
} from '../interfaces/user_activity_log_interface.js';
import { userActivityLogRepository } from '../repositories/user_activity_log_repository.js';
import type { ListActivityLogQuerySchema } from '../schemas/user_activity_log_schema.js';

export class UserActivityLogService {
  async record(data: CreateActivityLogInput): Promise<void> {
    await userActivityLogRepository.create(data);
  }

  async findById(id: number): Promise<UserActivityLogPublic> {
    const log = await userActivityLogRepository.findById(id);
    if (!log) {
      throw new AppError(404, 'Registro de atividade não encontrado');
    }
    return log;
  }

  async findCadastralForCliente(
    clienteId: number,
    representanteIds: number[],
  ): Promise<UserActivityLogPublic[]> {
    return userActivityLogRepository.findCadastralForCliente(clienteId, representanteIds);
  }

  async list(
    query: ListActivityLogQuerySchema,
  ): Promise<PaginatedResult<UserActivityLogPublic>> {
    const pagination = parsePagination(query);
    const { rows, count } = await userActivityLogRepository.findAndCountAll(
      {
        user_id: query.user_id,
        entidade: query.entidade,
        acao: query.acao,
      },
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }
}

export const userActivityLogService = new UserActivityLogService();
