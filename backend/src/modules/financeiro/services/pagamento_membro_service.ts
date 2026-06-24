import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import type {
  CreatePagamentoMembroInput,
  PagamentoMembroPublic,
  ListPagamentosMembrosFilters,
  SaldoDevedorMembro,
} from '../interfaces/pagamento_membro_interface.js';
import type { FinanceiroAlertaSaldoDevedor } from '../interfaces/financeiro_alerta_interface.js';
import { pagamentoMembroRepository } from '../repositories/pagamento_membro_repository.js';
import type {
  CreatePagamentoMembroSchema,
  ListPagamentosMembrosQuerySchema,
  UpdatePagamentoMembroSchema,
} from '../schemas/pagamento_membro_schema.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export class PagamentoMembroService {
  async create(data: CreatePagamentoMembroSchema): Promise<PagamentoMembroPublic> {
    await equipePublic.findMembroById(data.membro_id);
    await eventosPublic.findById(data.evento_id);

    const existing = await pagamentoMembroRepository.findByMembroAndEvento(
      data.membro_id,
      data.evento_id,
    );
    if (existing) {
      throw new AppError(409, 'Já existe pagamento para este membro neste evento');
    }

    const input: CreatePagamentoMembroInput = {
      membro_id: data.membro_id,
      evento_id: data.evento_id,
      valor_total: data.valor_total,
    };

    return sequelize.transaction((transaction) =>
      pagamentoMembroRepository.create(input, transaction),
    );
  }

  async list(
    query: ListPagamentosMembrosQuerySchema,
  ): Promise<PaginatedResult<PagamentoMembroPublic>> {
    const pagination = parsePagination(query);
    const filters: ListPagamentosMembrosFilters = {
      evento_id: query.evento_id,
      membro_id: query.membro_id,
    };

    const { rows, count } = await pagamentoMembroRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async findById(id: number): Promise<PagamentoMembroPublic> {
    const pagamento = await pagamentoMembroRepository.findById(id);
    if (!pagamento) {
      throw new AppError(404, 'Pagamento de membro não encontrado');
    }
    return pagamento;
  }

  async getSaldoDevedor(membroId: number, eventoId?: number): Promise<SaldoDevedorMembro> {
    await equipePublic.findMembroById(membroId);

    const filters: ListPagamentosMembrosFilters = {
      membro_id: membroId,
      evento_id: eventoId,
    };

    const saldoDevedor = await pagamentoMembroRepository.sumSaldoDevedor(filters);

    return {
      membro_id: membroId,
      evento_id: eventoId ?? null,
      saldo_devedor: saldoDevedor,
    };
  }

  async listSaldosDevedoresPendentes(): Promise<FinanceiroAlertaSaldoDevedor[]> {
    return pagamentoMembroRepository.listSaldosDevedoresPendentes();
  }

  async update(id: number, data: UpdatePagamentoMembroSchema): Promise<PagamentoMembroPublic> {
    const current = await this.findById(id);
    this.assertEditavel(current);

    if (data.valor_total !== undefined && data.valor_total < current.valor_pago) {
      throw new AppError(409, 'valor_total não pode ser menor que valor_pago');
    }

    const updated = await sequelize.transaction((transaction) =>
      pagamentoMembroRepository.update(id, data, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Pagamento de membro não encontrado');
    }

    return updated;
  }

  async registrarPagamento(id: number, valor: number): Promise<PagamentoMembroPublic> {
    const current = await this.findById(id);
    const incremento = roundMoney(valor);
    const novoValorPago = roundMoney(current.valor_pago + incremento);

    if (novoValorPago > current.valor_total) {
      throw new AppError(409, 'Pagamento excede valor_total');
    }

    const updated = await sequelize.transaction((transaction) =>
      pagamentoMembroRepository.registrarPagamento(id, incremento, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Pagamento de membro não encontrado');
    }

    return updated;
  }

  async gerarParaEvento(
    eventoId: number,
    transaction?: Transaction,
  ): Promise<PagamentoMembroPublic[]> {
    const diarias = await equipePublic.listDiariasByEventoId(eventoId);
    const totaisPorMembro = new Map<number, number>();

    for (const diaria of diarias) {
      const eventoMembro = await eventosPublic.findEventoMembroByIdOnly(diaria.evento_membro_id);
      const atual = totaisPorMembro.get(eventoMembro.membro_id) ?? 0;
      totaisPorMembro.set(eventoMembro.membro_id, roundMoney(atual + diaria.valor));
    }

    const criados: PagamentoMembroPublic[] = [];

    const persist = async (tx: Transaction): Promise<void> => {
      for (const [membroId, valorTotal] of totaisPorMembro) {
        if (valorTotal <= 0) continue;

        const created = await pagamentoMembroRepository.createIfNotExists(
          {
            membro_id: membroId,
            evento_id: eventoId,
            valor_total: valorTotal,
          },
          tx,
        );

        if (created) {
          criados.push(created);
        }
      }
    };

    if (transaction) {
      await persist(transaction);
    } else {
      await sequelize.transaction(persist);
    }

    return criados;
  }

  private assertEditavel(pagamento: PagamentoMembroPublic): void {
    if (pagamento.valor_pago > 0 && pagamento.saldo <= 0) {
      throw new AppError(409, 'Pagamento quitado não pode ser alterado');
    }
  }
}

export const pagamentoMembroService = new PagamentoMembroService();
