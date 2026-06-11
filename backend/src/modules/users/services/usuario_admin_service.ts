import bcrypt from 'bcrypt';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { Endereco } from '../../enderecos/models/endereco_model.js';
import { USER_TIPO } from '../enum/index.js';
import type {
  CreateUsuarioAdminInput,
  UpdateUsuarioAdminInput,
  UsuarioAdminPublic,
} from '../interfaces/usuario_admin_interface.js';
import type { UpdateUserInput } from '../interfaces/user_interface.js';
import { cargoRepository } from '../repositories/cargo_repository.js';
import { userRepository } from '../repositories/user_repository.js';
import { usuarioAdminRepository } from '../repositories/usuario_admin_repository.js';
import type { ListUsuariosAdminQuerySchema } from '../schemas/usuario_admin_schema.js';

export class UsuarioAdminService {
  async create(data: CreateUsuarioAdminInput): Promise<UsuarioAdminPublic> {
    await this.assertCpfAvailable(data.cpf);
    await this.assertCargoExists(data.cargo_id);
    await this.assertEnderecoExists(data.endereco_id);

    return sequelize.transaction(async (transaction) => {
      let userId = data.user_id;

      if (userId !== undefined) {
        const user = await userRepository.findById(userId);
        if (!user) {
          throw new AppError(404, 'Usuário não encontrado');
        }

        const existingProfile = await usuarioAdminRepository.findByUserId(userId);
        if (existingProfile) {
          throw new AppError(409, 'Usuário já possui perfil admin');
        }

        if (user.tipo !== USER_TIPO.ADMIN) {
          await userRepository.update(userId, { tipo: USER_TIPO.ADMIN }, transaction);
        }
      } else {
        await this.assertEmailAvailable(data.email!);
        if (data.username) {
          await this.assertUsernameAvailable(data.username);
        }

        const senha_hash = await bcrypt.hash(data.senha!, 10);
        const user = await userRepository.create(
          {
            email: data.email!,
            username: data.username,
            senha: data.senha!,
            tipo: USER_TIPO.ADMIN,
            ativo: true,
            senha_hash,
          },
          transaction,
        );
        userId = user.id;
      }

      return usuarioAdminRepository.create({ ...data, user_id: userId! }, transaction);
    });
  }

  async findById(id: number): Promise<UsuarioAdminPublic> {
    const admin = await usuarioAdminRepository.findById(id);
    if (!admin) {
      throw new AppError(404, 'Usuário admin não encontrado');
    }
    return admin;
  }

  async list(
    query: ListUsuariosAdminQuerySchema,
  ): Promise<PaginatedResult<UsuarioAdminPublic>> {
    const pagination = parsePagination(query);
    const { rows, count } = await usuarioAdminRepository.findAndCountAll(
      {
        search: query.q,
        cargo_id: query.cargo_id,
        ativo: query.ativo,
      },
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdateUsuarioAdminInput, actorId: number): Promise<UsuarioAdminPublic> {
    const current = await usuarioAdminRepository.findById(id);
    if (!current) {
      throw new AppError(404, 'Usuário admin não encontrado');
    }

    if (data.ativo === false && current.user_id === actorId) {
      throw new AppError(400, 'Não é possível desativar o próprio usuário');
    }

    if (data.cpf !== undefined) {
      await this.assertCpfAvailable(data.cpf, id);
    }
    if (data.cargo_id !== undefined) {
      await this.assertCargoExists(data.cargo_id);
    }
    if (data.endereco_id !== undefined) {
      await this.assertEnderecoExists(data.endereco_id);
    }
    if (data.email !== undefined) {
      await this.assertEmailAvailable(data.email, current.user_id);
    }
    if (data.username) {
      await this.assertUsernameAvailable(data.username, current.user_id);
    }

    return sequelize.transaction(async (transaction) => {
      const userPayload: UpdateUserInput & { senha_hash?: string } = {};
      if (data.email !== undefined) userPayload.email = data.email;
      if (data.username !== undefined) userPayload.username = data.username;
      if (data.ativo !== undefined) userPayload.ativo = data.ativo;
      if (data.senha) {
        userPayload.senha_hash = await bcrypt.hash(data.senha, 10);
      }

      if (Object.keys(userPayload).length > 0) {
        const updatedUser = await userRepository.update(current.user_id, userPayload, transaction);
        if (!updatedUser) {
          throw new AppError(404, 'Usuário não encontrado');
        }
      }

      const updated = await usuarioAdminRepository.update(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Usuário admin não encontrado');
      }
      return updated;
    });
  }

  async delete(id: number, actorId: number): Promise<void> {
    const admin = await usuarioAdminRepository.findById(id);
    if (!admin) {
      throw new AppError(404, 'Usuário admin não encontrado');
    }

    if (admin.user_id === actorId) {
      throw new AppError(400, 'Não é possível excluir o próprio perfil admin');
    }

    await sequelize.transaction(async (transaction) => {
      await userRepository.update(admin.user_id, { ativo: false }, transaction);
      const deleted = await usuarioAdminRepository.delete(id, transaction);
      if (!deleted) {
        throw new AppError(404, 'Usuário admin não encontrado');
      }
    });
  }

  private async assertCpfAvailable(cpf: string, excludeId?: number): Promise<void> {
    const existing = await usuarioAdminRepository.findByCpf(cpf, excludeId);
    if (existing) {
      throw new AppError(409, 'CPF já cadastrado para outro admin');
    }
  }

  private async assertEmailAvailable(email: string, excludeUserId?: number): Promise<void> {
    const existing = await userRepository.findByEmail(email, excludeUserId);
    if (existing) {
      throw new AppError(409, 'E-mail já cadastrado');
    }
  }

  private async assertUsernameAvailable(username: string, excludeUserId?: number): Promise<void> {
    const existing = await userRepository.findByUsername(username, excludeUserId);
    if (existing) {
      throw new AppError(409, 'Username já cadastrado');
    }
  }

  private async assertCargoExists(cargoId: number | null | undefined): Promise<void> {
    if (cargoId === undefined || cargoId === null) return;
    const cargo = await cargoRepository.findById(cargoId);
    if (!cargo) {
      throw new AppError(404, 'Cargo não encontrado');
    }
  }

  private async assertEnderecoExists(enderecoId: number | null | undefined): Promise<void> {
    if (enderecoId === undefined || enderecoId === null) return;
    const endereco = await Endereco.findByPk(enderecoId);
    if (!endereco) {
      throw new AppError(404, 'Endereço não encontrado');
    }
  }
}

export const usuarioAdminService = new UsuarioAdminService();
