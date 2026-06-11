import sequelize from '../../../shared/config/database.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { clienteRepository } from '../../clientes/repositories/cliente_repository.js';
import { ORCAMENTO_STATUS } from '../enum/index.js';
import type {
  CreateOrcamentoInput,
  OrcamentoListItem,
  OrcamentoPublic,
  UpdateOrcamentoInput,
} from '../interfaces/orcamento_interface.js';
import type {
  OrcamentoVersaoResumo,
  VersionarOrcamentoInput,
  VersionarOrcamentoResult,
} from '../interfaces/orcamento_versao_interface.js';
import { orcamentoRepository } from '../repositories/orcamento_repository.js';
import type { ListOrcamentosQuerySchema } from '../schemas/list_orcamentos_schema.js';

const EDITABLE_STATUSES = new Set<string>([
  ORCAMENTO_STATUS.RASCUNHO,
  ORCAMENTO_STATUS.PENDENTE,
]);

export class OrcamentoService {
  async create(data: CreateOrcamentoInput): Promise<OrcamentoPublic> {
    await this.assertClienteExists(data.cliente_id);

    return sequelize.transaction((transaction) => orcamentoRepository.create(data, transaction));
  }

  async findById(id: number): Promise<OrcamentoPublic> {
    const orcamento = await orcamentoRepository.findById(id);
    if (!orcamento) {
      throw new AppError(404, 'Orçamento não encontrado');
    }
    return orcamento;
  }

  async list(query: ListOrcamentosQuerySchema): Promise<PaginatedResult<OrcamentoListItem>> {
    const pagination = parsePagination(query);
    const filters = {
      cliente_id: query.cliente_id,
      status: query.status,
      orcamento_raiz_id: query.orcamento_raiz_id,
      search: query.q,
    };

    const { rows, count } = await orcamentoRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async update(id: number, data: UpdateOrcamentoInput): Promise<OrcamentoPublic> {
    const current = await this.findById(id);
    this.assertEditable(current);

    if (data.cliente_id !== undefined) {
      await this.assertClienteExists(data.cliente_id);
    }

    const updated = await sequelize.transaction((transaction) =>
      orcamentoRepository.update(id, data, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Orçamento não encontrado');
    }

    return updated;
  }

  async delete(id: number): Promise<void> {
    const orcamento = await this.findById(id);
    this.assertEditable(orcamento);

    const deleted = await sequelize.transaction((transaction) =>
      orcamentoRepository.delete(id, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Orçamento não encontrado');
    }
  }

  async versionar(id: number, data: VersionarOrcamentoInput): Promise<VersionarOrcamentoResult> {
    const source = await this.findById(id);

    if (source.status === ORCAMENTO_STATUS.CANCELADO) {
      throw new AppError(409, 'Orçamento cancelado não pode ser versionado');
    }

    const raizId = orcamentoRepository.resolveRaizId(source);

    return sequelize.transaction(async (transaction) => {
      const novaVersao = await orcamentoRepository.createVersionFrom(source, data, transaction);
      await orcamentoRepository.supersedeIfDraft(source, transaction);

      return {
        orcamento_raiz_id: raizId,
        versao_anterior_id: source.id,
        nova_versao: novaVersao,
      };
    });
  }

  async listVersoes(id: number): Promise<OrcamentoVersaoResumo[]> {
    const orcamento = await this.findById(id);
    const raizId = orcamentoRepository.resolveRaizId(orcamento);
    return orcamentoRepository.findVersoesResumoByRaiz(raizId);
  }

  assertEditable(orcamento: OrcamentoPublic): void {
    if (!EDITABLE_STATUSES.has(orcamento.status)) {
      throw new AppError(409, 'Orçamento não pode ser alterado neste status');
    }
  }

  private async assertClienteExists(clienteId: number): Promise<void> {
    const cliente = await clienteRepository.findById(clienteId);
    if (!cliente) {
      throw new AppError(404, 'Cliente não encontrado');
    }
    if (!cliente.ativo) {
      throw new AppError(409, 'Cliente inativo não pode receber orçamento');
    }
  }
}

export const orcamentoService = new OrcamentoService();
