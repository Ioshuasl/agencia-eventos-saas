import sequelize from '../../../shared/config/database.js';
import type { Transaction } from 'sequelize';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { enderecoRepository } from '../../enderecos/repositories/endereco_repository.js';
import { USER_TIPO, userService } from '../../users/users_public.js';
import type {
  CreateFornecedorInput,
  FornecedorPublic,
  ListFornecedoresFilters,
  UpdateFornecedorInput,
} from '../interfaces/fornecedor_interface.js';
import { fornecedorRepository } from '../repositories/fornecedor_repository.js';
import type { ListFornecedoresQuerySchema } from '../schemas/list_fornecedores_schema.js';

export class FornecedorService {
  async create(data: CreateFornecedorInput): Promise<FornecedorPublic> {
    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.user_id != null) {
      await this.assertUserAvailableForFornecedor(data.user_id);
    }

    await this.assertCnpjAvailable(data.cnpj);

    return sequelize.transaction((transaction) => this.createInTransaction(data, transaction));
  }

  async createInTransaction(
    data: CreateFornecedorInput,
    transaction: Transaction,
  ): Promise<FornecedorPublic> {
    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.user_id != null) {
      await this.assertUserAvailableForFornecedor(data.user_id, undefined, transaction);
    }

    await this.assertCnpjAvailable(data.cnpj);

    return fornecedorRepository.create(data, transaction);
  }

  async updateAtivo(
    id: number,
    ativo: boolean,
    transaction?: Transaction,
  ): Promise<FornecedorPublic> {
    const current = await this.findById(id);
    const run = async (tx: Transaction) => {
      const updated = await fornecedorRepository.update(id, current, { ativo }, tx);
      if (!updated) {
        throw new AppError(404, 'Fornecedor não encontrado');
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
  ): Promise<FornecedorPublic> {
    await this.assertUserAvailableForFornecedor(userId, id, transaction);
    const current = await this.findById(id);
    const updated = await fornecedorRepository.update(
      id,
      current,
      { user_id: userId, ativo: true },
      transaction,
    );
    if (!updated) {
      throw new AppError(404, 'Fornecedor não encontrado');
    }
    return updated;
  }

  async list(query: ListFornecedoresQuerySchema): Promise<PaginatedResult<FornecedorPublic>> {
    const pagination = parsePagination(query);
    const filters: ListFornecedoresFilters = {
      ativo: query.ativo,
      search: query.q,
    };

    const { rows, count } = await fornecedorRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<FornecedorPublic> {
    const fornecedor = await fornecedorRepository.findById(id);
    if (!fornecedor) {
      throw new AppError(404, 'Fornecedor não encontrado');
    }
    return fornecedor;
  }

  async findByUserId(userId: number): Promise<FornecedorPublic | null> {
    const fornecedor = await fornecedorRepository.findByUserId(userId);
    if (!fornecedor) {
      return null;
    }
    return this.findById(fornecedor.id);
  }

  async update(id: number, data: UpdateFornecedorInput): Promise<FornecedorPublic> {
    const current = await this.findById(id);

    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.user_id !== undefined && data.user_id !== null) {
      await this.assertUserAvailableForFornecedor(data.user_id, id);
    }

    if (data.cnpj !== undefined) {
      await this.assertCnpjAvailable(data.cnpj, id);
    }

    const updated = await sequelize.transaction((transaction) =>
      fornecedorRepository.update(id, current, data, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Fornecedor não encontrado');
    }

    return updated;
  }

  async delete(id: number): Promise<void> {
    const fornecedor = await fornecedorRepository.findById(id);
    if (!fornecedor) {
      throw new AppError(404, 'Fornecedor não encontrado');
    }

    if (fornecedor.user_id != null) {
      throw new AppError(
        409,
        'Fornecedor possui conta de usuário vinculada — remova o vínculo antes de excluir',
      );
    }

    const deleted = await sequelize.transaction((transaction) =>
      fornecedorRepository.delete(id, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Fornecedor não encontrado');
    }
  }

  private async assertEnderecoExists(enderecoId: number): Promise<void> {
    const endereco = await enderecoRepository.findById(enderecoId);
    if (!endereco) {
      throw new AppError(404, 'Endereço não encontrado');
    }
  }

  private async assertCnpjAvailable(cnpj: string, excludeFornecedorId?: number): Promise<void> {
    const existing = await fornecedorRepository.findByCnpj(cnpj, excludeFornecedorId);
    if (existing) {
      throw new AppError(409, 'CNPJ já cadastrado para outro fornecedor');
    }
  }

  private async assertUserAvailableForFornecedor(
    userId: number,
    excludeFornecedorId?: number,
    transaction?: Transaction,
  ): Promise<void> {
    const user = await userService.findById(userId, transaction);

    if (user.tipo !== USER_TIPO.FORNECEDOR) {
      throw new AppError(409, 'Usuário deve ser do tipo FORNECEDOR');
    }

    const existing = await fornecedorRepository.findByUserId(userId);
    if (existing && existing.id !== excludeFornecedorId) {
      throw new AppError(409, 'Usuário já vinculado a outro fornecedor');
    }
  }
}

export const fornecedorService = new FornecedorService();
