import sequelize from '../../../shared/config/database.js';
import type { Transaction } from 'sequelize';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { enderecoRepository } from '../../enderecos/repositories/endereco_repository.js';
import { USER_TIPO, userService } from '../../users/users_public.js';
import type {
  CreateMembroInput,
  ListMembrosFilters,
  MembroPublic,
  UpdateMembroInput,
} from '../interfaces/membro_interface.js';
import type { MembroTagAttributes } from '../interfaces/membro_tag_interface.js';
import { funcaoRepository } from '../repositories/funcao_repository.js';
import { membroRepository } from '../repositories/membro_repository.js';
import { membroTagRepository } from '../repositories/membro_tag_repository.js';
import type { ListMembrosQuerySchema, SetMembroTagsSchema } from '../schemas/membro_schema.js';
import { membroTagService } from './membro_tag_service.js';

export class MembroService {
  async create(data: CreateMembroInput): Promise<MembroPublic> {
    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.funcao_padrao_id != null) {
      await this.assertFuncaoExists(data.funcao_padrao_id);
    }

    if (data.user_id != null) {
      await this.assertUserAvailableForMembro(data.user_id);
    }

    await this.assertCpfAvailable(data.cpf);

    return sequelize.transaction((transaction) => this.createInTransaction(data, transaction));
  }

  async createInTransaction(
    data: CreateMembroInput,
    transaction: Transaction,
  ): Promise<MembroPublic> {
    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.funcao_padrao_id != null) {
      await this.assertFuncaoExists(data.funcao_padrao_id);
    }

    if (data.user_id != null) {
      await this.assertUserAvailableForMembro(data.user_id, undefined, transaction);
    }

    await this.assertCpfAvailable(data.cpf);

    return membroRepository.create(data, transaction);
  }

  async updateAtivo(id: number, ativo: boolean, transaction?: Transaction): Promise<MembroPublic> {
    const current = await this.findById(id);
    const run = async (tx: Transaction) => {
      const updated = await membroRepository.update(id, current, { ativo }, tx);
      if (!updated) {
        throw new AppError(404, 'Membro não encontrado');
      }
      if (updated.user_id != null) {
        await userService.updateAtivo(updated.user_id, ativo, tx);
      }
      return updated;
    };
    if (transaction) {
      return run(transaction);
    }
    return sequelize.transaction(run);
  }

  async vincularContaInTransaction(
    id: number,
    userId: number,
    transaction: Transaction,
  ): Promise<MembroPublic> {
    await this.assertUserAvailableForMembro(userId, id, transaction);
    const current = await this.findById(id);
    const updated = await membroRepository.update(
      id,
      current,
      { user_id: userId, ativo: true },
      transaction,
    );
    if (!updated) {
      throw new AppError(404, 'Membro não encontrado');
    }
    return updated;
  }

  async list(query: ListMembrosQuerySchema): Promise<PaginatedResult<MembroPublic>> {
    const pagination = parsePagination(query);
    const filters: ListMembrosFilters = {
      search: query.q,
      ativo: query.ativo,
      tipo: query.tipo,
      funcao_padrao_id: query.funcao_padrao_id,
    };

    const { rows, count } = await membroRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<MembroPublic> {
    const membro = await membroRepository.findById(id);
    if (!membro) {
      throw new AppError(404, 'Membro não encontrado');
    }
    return membro;
  }

  async update(id: number, data: UpdateMembroInput): Promise<MembroPublic> {
    const current = await this.findById(id);

    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.funcao_padrao_id != null) {
      await this.assertFuncaoExists(data.funcao_padrao_id);
    }

    if (data.user_id !== undefined && data.user_id !== null) {
      await this.assertUserAvailableForMembro(data.user_id, id);
    }

    if (data.cpf !== undefined) {
      await this.assertCpfAvailable(data.cpf, id);
    }

    const updated = await sequelize.transaction((transaction) =>
      membroRepository.update(id, current, data, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Membro não encontrado');
    }

    if (data.ativo === false && updated.user_id != null) {
      await userService.updateAtivo(updated.user_id, false);
    }

    if (data.ativo === true && updated.user_id != null) {
      await userService.updateAtivo(updated.user_id, true);
    }

    return updated;
  }

  async inativar(id: number): Promise<MembroPublic> {
    const current = await this.findById(id);
    if (!current.ativo) {
      return current;
    }

    const updated = await sequelize.transaction(async (transaction) => {
      if (current.user_id != null) {
        await userService.updateAtivo(current.user_id, false, transaction);
      }
      return membroRepository.setAtivo(id, false, transaction);
    });

    if (!updated) {
      throw new AppError(404, 'Membro não encontrado');
    }

    return updated;
  }

  async getTags(id: number): Promise<MembroTagAttributes[]> {
    const membro = await this.findById(id);
    return membro.tags;
  }

  async setTags(id: number, data: SetMembroTagsSchema): Promise<MembroPublic> {
    await this.findById(id);
    await membroTagService.assertAllExist(data.tag_ids);

    const updated = await sequelize.transaction(async (transaction) => {
      await membroTagRepository.setMembroTags(id, data.tag_ids, transaction);
      return membroRepository.findById(id, transaction);
    });

    if (!updated) {
      throw new AppError(404, 'Membro não encontrado');
    }

    return updated;
  }

  private async assertEnderecoExists(enderecoId: number): Promise<void> {
    const endereco = await enderecoRepository.findById(enderecoId);
    if (!endereco) {
      throw new AppError(404, 'Endereço não encontrado');
    }
  }

  private async assertFuncaoExists(funcaoId: number): Promise<void> {
    const funcao = await funcaoRepository.findById(funcaoId);
    if (!funcao) {
      throw new AppError(404, 'Função não encontrada');
    }
  }

  private async assertCpfAvailable(cpf: string, excludeMembroId?: number): Promise<void> {
    const existing = await membroRepository.findByCpf(cpf, excludeMembroId);
    if (existing) {
      throw new AppError(409, 'CPF já cadastrado para outro membro');
    }
  }

  private async assertUserAvailableForMembro(
    userId: number,
    excludeMembroId?: number,
    transaction?: Transaction,
  ): Promise<void> {
    const user = await userService.findById(userId, transaction);

    if (user.tipo !== USER_TIPO.MEMBRO) {
      throw new AppError(409, 'Usuário deve ser do tipo MEMBRO');
    }

    const existing = await membroRepository.findByUserId(userId);
    if (existing && existing.id !== excludeMembroId) {
      throw new AppError(409, 'Usuário já vinculado a outro membro');
    }
  }
}

export const membroService = new MembroService();
