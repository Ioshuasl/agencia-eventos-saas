import type { Transaction } from 'sequelize';
import type {
  CreateFornecedorInput,
  FornecedorPublic,
  UpdateFornecedorInput,
} from './interfaces/fornecedor_interface.js';
import { fornecedorRepository } from './repositories/fornecedor_repository.js';
import type { FornecedorAvaliacaoAttributes } from './interfaces/fornecedor_avaliacao_interface.js';
import { fornecedorAvaliacaoService } from './services/fornecedor_avaliacao_service.js';
import { fornecedorService } from './services/fornecedor_service.js';

export { fornecedorService, FornecedorService } from './services/fornecedor_service.js';

export type {
  FornecedorAttributes,
  FornecedorPublic,
  CreateFornecedorInput,
  UpdateFornecedorInput,
  ListFornecedoresFilters,
} from './interfaces/fornecedor_interface.js';
export type { FornecedorAvaliacaoAttributes } from './interfaces/fornecedor_avaliacao_interface.js';

/** API pública do módulo fornecedores para cross-module (eventos, financeiro, etc.). */
export const fornecedoresPublic = {
  findById: (id: number): Promise<FornecedorPublic> => fornecedorService.findById(id),
  findByUserId: (userId: number): Promise<FornecedorPublic | null> =>
    fornecedorService.findByUserId(userId),
  findByIdNullable: (id: number): Promise<FornecedorPublic | null> =>
    fornecedorRepository.findById(id),
  create: (data: CreateFornecedorInput): Promise<FornecedorPublic> => fornecedorService.create(data),
  createInTransaction: (
    data: CreateFornecedorInput,
    transaction: Transaction,
  ): Promise<FornecedorPublic> => fornecedorService.createInTransaction(data, transaction),
  update: (id: number, data: UpdateFornecedorInput): Promise<FornecedorPublic> =>
    fornecedorService.update(id, data),
  updateAtivo: (id: number, ativo: boolean, transaction?: Transaction): Promise<FornecedorPublic> =>
    fornecedorService.updateAtivo(id, ativo, transaction),
  vincularContaInTransaction: (
    id: number,
    userId: number,
    transaction: Transaction,
  ): Promise<FornecedorPublic> =>
    fornecedorService.vincularContaInTransaction(id, userId, transaction),
  list: (query: { ativo?: boolean; page?: number; limit?: number }) =>
    fornecedorService.list({
      page: query.page ?? 1,
      limit: query.limit ?? 50,
      ativo: query.ativo,
    }),
  listAvaliacoes: (fornecedorId: number): Promise<FornecedorAvaliacaoAttributes[]> =>
    fornecedorAvaliacaoService.list(fornecedorId),
};
