import bcrypt from 'bcrypt';
import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import type {
  CreateUserInput,
  ListUsersFilters,
  UpdateUserInput,
  UserPublic,
} from '../interfaces/user_interface.js';
import { toUserPublic, userRepository } from '../repositories/user_repository.js';
import type { ListUsersQuerySchema } from '../schemas/user_schema.js';

export class UserService {
  async create(data: CreateUserInput): Promise<UserPublic> {
    return sequelize.transaction((transaction) => this.createInTransaction(data, transaction));
  }

  async createInTransaction(
    data: CreateUserInput,
    transaction: Transaction,
  ): Promise<UserPublic> {
    await this.assertEmailAvailable(data.email);
    if (data.username) {
      await this.assertUsernameAvailable(data.username);
    }

    const senha_hash = await bcrypt.hash(data.senha, 10);
    const user = await userRepository.create({ ...data, senha_hash }, transaction);
    return toUserPublic(user);
  }

  async findById(id: number, transaction?: Transaction): Promise<UserPublic> {
    const user = await userRepository.findById(id, transaction);
    if (!user) {
      throw new AppError(404, 'Usuário não encontrado');
    }
    return toUserPublic(user);
  }

  async list(query: ListUsersQuerySchema): Promise<PaginatedResult<UserPublic>> {
    const pagination = parsePagination(query);
    const filters: ListUsersFilters = {
      tipo: query.tipo,
      ativo: query.ativo,
      search: query.q,
    };

    const { rows, count } = await userRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows.map(toUserPublic), count, pagination);
  }

  async update(id: number, data: UpdateUserInput): Promise<UserPublic> {
    if (data.email !== undefined) {
      await this.assertEmailAvailable(data.email, id);
    }
    if (data.username) {
      await this.assertUsernameAvailable(data.username, id);
    }

    const payload: UpdateUserInput & { senha_hash?: string } = { ...data };
    if (data.senha) {
      payload.senha_hash = await bcrypt.hash(data.senha, 10);
      delete payload.senha;
    }

    const updated = await userRepository.update(id, payload);
    if (!updated) {
      throw new AppError(404, 'Usuário não encontrado');
    }
    return toUserPublic(updated);
  }

  async updateAtivo(id: number, ativo: boolean, transaction?: Transaction): Promise<void> {
    const updated = await userRepository.update(id, { ativo }, transaction);
    if (!updated) {
      throw new AppError(404, 'Usuário não encontrado');
    }
  }

  async deactivate(id: number, actorId: number): Promise<UserPublic> {
    if (id === actorId) {
      throw new AppError(400, 'Não é possível desativar o próprio usuário');
    }

    const updated = await userRepository.update(id, { ativo: false });
    if (!updated) {
      throw new AppError(404, 'Usuário não encontrado');
    }
    return toUserPublic(updated);
  }

  private async assertEmailAvailable(email: string, excludeId?: number): Promise<void> {
    const existing = await userRepository.findByEmail(email, excludeId);
    if (existing) {
      throw new AppError(409, 'E-mail já cadastrado');
    }
  }

  private async assertUsernameAvailable(username: string, excludeId?: number): Promise<void> {
    const existing = await userRepository.findByUsername(username, excludeId);
    if (existing) {
      throw new AppError(409, 'Username já cadastrado');
    }
  }
}

export const userService = new UserService();
