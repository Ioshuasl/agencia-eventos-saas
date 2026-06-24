import { AppError } from '../../../shared/utils/app_error.js';
import type { PaginatedResult } from '../../../shared/utils/pagination.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type { PagamentoMembroPublic } from '../../financeiro/interfaces/pagamento_membro_interface.js';
import type { SaldoDevedorMembro } from '../../financeiro/interfaces/pagamento_membro_interface.js';
import type { MembroAttributes } from '../interfaces/membro_interface.js';
import { membroRepository } from '../repositories/membro_repository.js';
import type {
  ListMembroPagamentosQuerySchema,
  SaldoDevedorMembroQuerySchema,
} from '../schemas/membro_pagamento_schema.js';

export class MembroPagamentoService {
  async list(
    userId: number,
    query: ListMembroPagamentosQuerySchema,
  ): Promise<PaginatedResult<PagamentoMembroPublic>> {
    const membro = await this.resolveMembro(userId);

    return financeiroPublic.listPagamentosMembros({
      ...query,
      membro_id: membro.id,
    });
  }

  async getSaldoDevedor(
    userId: number,
    query: SaldoDevedorMembroQuerySchema,
  ): Promise<SaldoDevedorMembro> {
    const membro = await this.resolveMembro(userId);
    return financeiroPublic.getSaldoDevedorMembro(membro.id, query.evento_id);
  }

  async findByIdForMembro(userId: number, pagamentoId: number): Promise<PagamentoMembroPublic> {
    const membro = await this.resolveMembro(userId);
    const pagamento = await financeiroPublic.findPagamentoMembroById(pagamentoId);

    if (pagamento.membro_id !== membro.id) {
      throw new AppError(404, 'Pagamento não encontrado');
    }

    return pagamento;
  }

  private async resolveMembro(userId: number): Promise<MembroAttributes> {
    const membro = await membroRepository.findByUserId(userId);
    if (!membro) {
      throw new AppError(403, 'Usuário não vinculado a membro');
    }
    return membro;
  }
}

export const membroPagamentoService = new MembroPagamentoService();
