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
import { CLIENTE_TIPO } from '../enum/index.js';
import type {
  ClientePublic,
  CreateClienteInput,
  ListClientesFilters,
  UpdateClienteInput,
} from '../interfaces/cliente_interface.js';
import { clienteRepository } from '../repositories/cliente_repository.js';
import type { ListClientesQuerySchema } from '../schemas/list_clientes_schema.js';

export class ClienteService {
  async create(data: CreateClienteInput): Promise<ClientePublic> {
    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.user_id != null) {
      await this.assertUserAvailableForCliente(data.user_id);
    }

    if (data.tipo === CLIENTE_TIPO.PF) {
      await this.assertCpfAvailable(data.cpf);
    } else {
      await this.assertCnpjAvailable(data.cnpj);
    }

    return sequelize.transaction((transaction) => this.createInTransaction(data, transaction));
  }

  async createInTransaction(
    data: CreateClienteInput,
    transaction: Transaction,
  ): Promise<ClientePublic> {
    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.user_id != null) {
      await this.assertUserAvailableForCliente(data.user_id, undefined, transaction);
    }

    if (data.tipo === CLIENTE_TIPO.PF) {
      await this.assertCpfAvailable(data.cpf);
    } else {
      await this.assertCnpjAvailable(data.cnpj);
    }

    return clienteRepository.create(data, transaction);
  }

  async updateAtivo(id: number, ativo: boolean, transaction?: Transaction): Promise<ClientePublic> {
    const current = await this.findById(id);
    const run = async (tx: Transaction) => {
      const updated = await clienteRepository.update(id, current, { ativo }, tx);
      if (!updated) {
        throw new AppError(404, 'Cliente não encontrado');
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
  ): Promise<ClientePublic> {
    await this.assertUserAvailableForCliente(userId, id, transaction);
    const current = await this.findById(id);
    const updated = await clienteRepository.update(
      id,
      current,
      { user_id: userId, ativo: true },
      transaction,
    );
    if (!updated) {
      throw new AppError(404, 'Cliente não encontrado');
    }
    return updated;
  }

  async list(query: ListClientesQuerySchema): Promise<PaginatedResult<ClientePublic>> {
    const pagination = parsePagination(query);
    const filters: ListClientesFilters = {
      tipo: query.tipo,
      classificacao: query.classificacao,
      ativo: query.ativo,
      search: query.q,
    };

    const { rows, count } = await clienteRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<ClientePublic> {
    const cliente = await clienteRepository.findById(id);
    if (!cliente) {
      throw new AppError(404, 'Cliente não encontrado');
    }
    return cliente;
  }

  async findByUserId(userId: number): Promise<ClientePublic | null> {
    const cliente = await clienteRepository.findByUserId(userId);
    if (!cliente) {
      return null;
    }
    return this.findById(cliente.id);
  }

  async update(id: number, data: UpdateClienteInput): Promise<ClientePublic> {
    const current = await this.findById(id);

    if (data.endereco_id != null && data.endereco) {
      throw new AppError(400, 'Informe endereco_id ou endereco aninhado, não ambos');
    }

    if (data.endereco_id != null) {
      await this.assertEnderecoExists(data.endereco_id);
    }

    if (data.user_id !== undefined && data.user_id !== null) {
      await this.assertUserAvailableForCliente(data.user_id, id);
    }

    if (current.tipo === CLIENTE_TIPO.PF) {
      if ('cnpj' in data && data.cnpj !== undefined) {
        throw new AppError(400, 'Não é possível alterar CNPJ em cliente PF');
      }
      if ('razao_social' in data || 'nome_fantasia' in data) {
        throw new AppError(400, 'Campos PJ não aplicáveis a cliente PF');
      }
      if ('cpf' in data && data.cpf !== undefined) {
        await this.assertCpfAvailable(data.cpf, id);
      }
    } else {
      if ('cpf' in data && data.cpf !== undefined) {
        throw new AppError(400, 'Não é possível alterar CPF em cliente PJ');
      }
      if ('nome' in data && data.nome !== undefined) {
        throw new AppError(400, 'Campo nome não aplicável a cliente PJ');
      }
      if ('cnpj' in data && data.cnpj !== undefined) {
        await this.assertCnpjAvailable(data.cnpj, id);
      }
    }

    const updated = await sequelize.transaction((transaction) =>
      clienteRepository.update(id, current, data, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Cliente não encontrado');
    }

    return updated;
  }

  async delete(id: number): Promise<void> {
    const cliente = await clienteRepository.findById(id);
    if (!cliente) {
      throw new AppError(404, 'Cliente não encontrado');
    }

    if (cliente.user_id != null) {
      throw new AppError(
        409,
        'Cliente possui conta de usuário vinculada — remova o vínculo antes de excluir',
      );
    }

    const deleted = await sequelize.transaction((transaction) =>
      clienteRepository.delete(id, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Cliente não encontrado');
    }
  }

  private async assertEnderecoExists(enderecoId: number): Promise<void> {
    const endereco = await enderecoRepository.findById(enderecoId);
    if (!endereco) {
      throw new AppError(404, 'Endereço não encontrado');
    }
  }

  private async assertCpfAvailable(cpf: string, excludeClienteId?: number): Promise<void> {
    const existing = await clienteRepository.findByCpf(cpf, excludeClienteId);
    if (existing) {
      throw new AppError(409, 'CPF já cadastrado para outro cliente');
    }
  }

  private async assertCnpjAvailable(cnpj: string, excludeClienteId?: number): Promise<void> {
    const existing = await clienteRepository.findByCnpj(cnpj, excludeClienteId);
    if (existing) {
      throw new AppError(409, 'CNPJ já cadastrado para outro cliente');
    }
  }

  private async assertUserAvailableForCliente(
    userId: number,
    excludeClienteId?: number,
    transaction?: Transaction,
  ): Promise<void> {
    const user = await userService.findById(userId, transaction);

    if (user.tipo !== USER_TIPO.CLIENTE) {
      throw new AppError(409, 'Usuário deve ser do tipo CLIENTE');
    }

    const existing = await clienteRepository.findByUserId(userId);
    if (existing && existing.id !== excludeClienteId) {
      throw new AppError(409, 'Usuário já vinculado a outro cliente');
    }
  }
}

export const clienteService = new ClienteService();
