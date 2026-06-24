import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { clientesPublic } from '../../clientes/clientes_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { orcamentosPublic } from '../../orcamentos/orcamentos_public.js';
import { RECEITA_STATUS } from '../enum/index.js';
import type {
  CreateReceitaInput,
  ListReceitasFilters,
  ReceitaPublic,
  UpdateReceitaInput,
} from '../interfaces/receita_interface.js';
import type {
  CreateReceitaParcelaInput,
  ReceitaParcelaAttributes,
  UpdateReceitaParcelaInput,
} from '../interfaces/receita_parcela_interface.js';
import type { FinanceiroAlertaParcela } from '../interfaces/financeiro_alerta_interface.js';
import { receitaRepository } from '../repositories/receita_repository.js';
import type {
  CreateReceitaSchema,
  ListReceitasQuerySchema,
  UpdateReceitaSchema,
} from '../schemas/receita_schema.js';
import type {
  CreateReceitaParcelaSchema,
  UpdateReceitaParcelaSchema,
} from '../schemas/receita_schema.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export class ReceitaService {
  async create(data: CreateReceitaSchema): Promise<ReceitaPublic> {
    const input = await this.prepareCreate(data);
    return sequelize.transaction((transaction) => receitaRepository.create(input, transaction));
  }

  async createInTransaction(
    data: CreateReceitaSchema,
    transaction: Transaction,
  ): Promise<ReceitaPublic> {
    const input = await this.prepareCreate(data, transaction);
    return receitaRepository.create(input, transaction);
  }

  private async prepareCreate(
    data: CreateReceitaSchema,
    transaction?: Transaction,
  ): Promise<CreateReceitaInput> {
    const evento = await eventosPublic.findByIdNullable(data.evento_id, transaction);
    if (!evento) {
      throw new AppError(404, 'Evento não encontrado');
    }

    if (data.cliente_id !== evento.cliente_id) {
      throw new AppError(
        409,
        'cliente_id deve corresponder ao cliente do evento/orçamento vinculado',
      );
    }

    const orcamentoId = data.orcamento_id ?? evento.orcamento_id;
    if (data.orcamento_id != null && data.orcamento_id !== evento.orcamento_id) {
      throw new AppError(409, 'orcamento_id não corresponde ao evento informado');
    }

    await clientesPublic.findById(data.cliente_id);

    if (orcamentoId != null) {
      const orcamento = await orcamentosPublic.findByIdNullable(orcamentoId, transaction);
      if (!orcamento) {
        throw new AppError(404, 'Orçamento não encontrado');
      }
      if (orcamento.cliente_id !== data.cliente_id) {
        throw new AppError(409, 'Orçamento não pertence ao cliente informado');
      }
    }

    const existing = await receitaRepository.findActiveByEventoId(
      data.evento_id,
      undefined,
      transaction,
    );
    if (existing) {
      throw new AppError(409, 'Já existe receita ativa para este evento');
    }

    if (data.parcelas?.length) {
      this.assertParcelasSum(data.valor_total, data.parcelas);
    }

    return {
      evento_id: data.evento_id,
      cliente_id: data.cliente_id,
      orcamento_id: orcamentoId,
      valor_total: data.valor_total,
      parcelas: data.parcelas,
    };
  }

  async list(query: ListReceitasQuerySchema): Promise<PaginatedResult<ReceitaPublic>> {
    const pagination = parsePagination(query);
    const filters: ListReceitasFilters = {
      evento_id: query.evento_id,
      cliente_id: query.cliente_id,
      status: query.status,
    };

    const { rows, count } = await receitaRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<ReceitaPublic> {
    const receita = await receitaRepository.findById(id);
    if (!receita) {
      throw new AppError(404, 'Receita não encontrada');
    }
    return receita;
  }

  async update(id: number, data: UpdateReceitaSchema): Promise<ReceitaPublic> {
    const current = await this.findById(id);

    if (current.status === RECEITA_STATUS.CANCELADA) {
      throw new AppError(409, 'Receita cancelada não pode ser alterada');
    }

    if (data.valor_total !== undefined && current.parcelas.length > 0) {
      this.assertParcelasSum(data.valor_total, current.parcelas);
    }

    const updated = await sequelize.transaction((transaction) =>
      receitaRepository.update(id, data as UpdateReceitaInput, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Receita não encontrada');
    }

    return updated;
  }

  async cancelar(id: number): Promise<ReceitaPublic> {
    const current = await this.findById(id);
    if (current.status === RECEITA_STATUS.CANCELADA) {
      return current;
    }

    const updated = await sequelize.transaction((transaction) =>
      receitaRepository.update(id, { status: RECEITA_STATUS.CANCELADA }, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Receita não encontrada');
    }

    return updated;
  }

  async listParcelasAlerta(diasAntecedencia: number): Promise<FinanceiroAlertaParcela[]> {
    return receitaRepository.listParcelasAlerta(diasAntecedencia);
  }

  async listParcelas(receitaId: number): Promise<ReceitaParcelaAttributes[]> {
    await this.findById(receitaId);
    return receitaRepository.listParcelas(receitaId);
  }

  async findParcelaById(receitaId: number, parcelaId: number): Promise<ReceitaParcelaAttributes> {
    await this.findById(receitaId);
    const parcela = await receitaRepository.findParcelaById(receitaId, parcelaId);
    if (!parcela) {
      throw new AppError(404, 'Parcela não encontrada');
    }
    return parcela;
  }

  async createParcela(
    receitaId: number,
    data: CreateReceitaParcelaSchema,
  ): Promise<ReceitaParcelaAttributes> {
    const receita = await this.findById(receitaId);
    if (receita.status === RECEITA_STATUS.CANCELADA) {
      throw new AppError(409, 'Receita cancelada não aceita novas parcelas');
    }

    const currentSum = roundMoney(
      receita.parcelas.reduce((sum, parcela) => sum + parcela.valor, 0),
    );
    const nextSum = roundMoney(currentSum + data.valor);
    if (nextSum > receita.valor_total) {
      throw new AppError(
        409,
        'Soma das parcelas não pode exceder o valor total da receita',
      );
    }

    return sequelize.transaction((transaction) =>
      receitaRepository.createParcela(receitaId, data as CreateReceitaParcelaInput, transaction),
    );
  }

  async updateParcela(
    receitaId: number,
    parcelaId: number,
    data: UpdateReceitaParcelaSchema,
  ): Promise<ReceitaParcelaAttributes> {
    const receita = await this.findById(receitaId);
    if (receita.status === RECEITA_STATUS.CANCELADA) {
      throw new AppError(409, 'Receita cancelada não permite alterar parcelas');
    }

    await this.findParcelaById(receitaId, parcelaId);

    if (data.valor !== undefined) {
      const othersSum = roundMoney(
        receita.parcelas
          .filter((p) => p.id !== parcelaId)
          .reduce((sum, p) => sum + p.valor, 0),
      );
      if (roundMoney(othersSum + data.valor) > receita.valor_total) {
        throw new AppError(
          409,
          'Soma das parcelas não pode exceder o valor total da receita',
        );
      }
    }

    const updated = await sequelize.transaction((transaction) =>
      receitaRepository.updateParcela(
        receitaId,
        parcelaId,
        data as UpdateReceitaParcelaInput,
        transaction,
      ),
    );

    if (!updated) {
      throw new AppError(404, 'Parcela não encontrada');
    }

    return updated;
  }

  async marcarParcelaPaga(
    receitaId: number,
    parcelaId: number,
  ): Promise<ReceitaParcelaAttributes> {
    const receita = await this.findById(receitaId);
    if (receita.status === RECEITA_STATUS.CANCELADA) {
      throw new AppError(409, 'Receita cancelada não permite baixa de parcela');
    }

    await this.findParcelaById(receitaId, parcelaId);

    const updated = await sequelize.transaction((transaction) =>
      receitaRepository.markParcelaPaga(receitaId, parcelaId, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Parcela não encontrada');
    }

    return updated;
  }

  async deleteParcela(receitaId: number, parcelaId: number): Promise<void> {
    const receita = await this.findById(receitaId);
    if (receita.status === RECEITA_STATUS.CANCELADA) {
      throw new AppError(409, 'Receita cancelada não permite excluir parcelas');
    }

    await this.findParcelaById(receitaId, parcelaId);

    const deleted = await sequelize.transaction((transaction) =>
      receitaRepository.deleteParcela(receitaId, parcelaId, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Parcela não encontrada');
    }
  }

  private assertParcelasSum(
    valorTotal: number,
    parcelas: Array<{ valor: number }>,
  ): void {
    const sum = roundMoney(parcelas.reduce((acc, parcela) => acc + parcela.valor, 0));
    if (sum !== roundMoney(valorTotal)) {
      throw new AppError(
        400,
        'A soma das parcelas deve ser igual ao valor_total da receita',
      );
    }
  }
}

export const receitaService = new ReceitaService();
