import { differenceInCalendarDays } from 'date-fns';
import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  buildPaginatedResult,
  parsePagination,
  type PaginatedResult,
} from '../../../shared/utils/pagination.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { orcamentosPublic } from '../../orcamentos/orcamentos_public.js';
import { EVENTO_STATUS } from '../enum/index.js';
import {
  MAX_EVENTO_DURACAO_DIAS,
  resolveDuracaoTipo,
} from '../helpers/evento_duracao_helper.js';
import type {
  CreateEventoInput,
  EventoListItem,
  EventoPublic,
  UpdateEventoInput,
} from '../interfaces/evento_interface.js';
import { eventoRepository } from '../repositories/evento_repository.js';
import type { ListEventosQuerySchema } from '../schemas/list_eventos_schema.js';

const DELETABLE_STATUSES = new Set<string>([EVENTO_STATUS.PLANEJAMENTO]);
const EDITABLE_STATUSES = new Set<string>([
  EVENTO_STATUS.PLANEJAMENTO,
  EVENTO_STATUS.EM_ANDAMENTO,
]);
const CANCELLABLE_STATUSES = new Set<string>([
  EVENTO_STATUS.PLANEJAMENTO,
  EVENTO_STATUS.EM_ANDAMENTO,
]);

export class EventoService {
  async create(data: CreateEventoInput): Promise<EventoPublic> {
    const orcamento = await orcamentosPublic.findById(data.orcamento_id);
    this.assertDatasValidas(data.data_inicio, data.data_fim);
    await this.assertNoActiveEventoForOrcamento(data.orcamento_id);

    const valorPrevisto = data.valor_previsto ?? orcamento.valor_total;
    const valorRealizado = data.valor_realizado ?? 0;

    return sequelize.transaction((transaction) =>
      this.createInTransaction(
        {
          ...data,
          valor_previsto: valorPrevisto,
          valor_realizado: valorRealizado,
        },
        transaction,
        orcamento.valor_total,
      ),
    );
  }

  async assertNoActiveEventoForOrcamento(orcamentoId: number): Promise<void> {
    const existing = await eventoRepository.findByOrcamentoId(orcamentoId);
    if (existing && existing.status !== EVENTO_STATUS.CANCELADO) {
      throw new AppError(409, 'Já existe evento vinculado a este orçamento');
    }
  }

  async createInTransaction(
    data: CreateEventoInput,
    transaction: Transaction,
    orcamentoValorTotal?: number,
  ): Promise<EventoPublic> {
    this.assertDatasValidas(data.data_inicio, data.data_fim);

    const existing = await eventoRepository.findByOrcamentoId(data.orcamento_id, transaction);
    if (existing && existing.status !== EVENTO_STATUS.CANCELADO) {
      throw new AppError(409, 'Já existe evento vinculado a este orçamento');
    }

    let valorBase = orcamentoValorTotal;
    if (valorBase === undefined) {
      const orcamento = await orcamentosPublic.findById(data.orcamento_id);
      valorBase = orcamento.valor_total;
    }

    const duracaoTipo = resolveDuracaoTipo(data.data_inicio, data.data_fim, data.duracao_tipo);
    const valorPrevisto = data.valor_previsto ?? valorBase;
    const valorRealizado = data.valor_realizado ?? 0;

    return eventoRepository.create(
      {
        ...data,
        status: EVENTO_STATUS.PLANEJAMENTO,
        duracao_tipo: duracaoTipo,
        valor_previsto: valorPrevisto,
        valor_realizado: valorRealizado,
      },
      transaction,
    );
  }

  async findById(id: number): Promise<EventoPublic> {
    const evento = await eventoRepository.findById(id);
    if (!evento) {
      throw new AppError(404, 'Evento não encontrado');
    }
    return evento;
  }

  async list(query: ListEventosQuerySchema): Promise<PaginatedResult<EventoListItem>> {
    const pagination = parsePagination(query);
    const filters = {
      cliente_id: query.cliente_id,
      orcamento_id: query.orcamento_id,
      status: query.status,
      search: query.q,
    };

    const { rows, count } = await eventoRepository.findAndCountAll(
      filters,
      pagination.offset,
      pagination.limit,
    );

    return buildPaginatedResult(rows, count, pagination);
  }

  async listEmAndamento(limit = 500): Promise<EventoListItem[]> {
    const { rows } = await eventoRepository.findAndCountAll(
      { status: EVENTO_STATUS.EM_ANDAMENTO },
      0,
      limit,
    );
    return rows;
  }

  async listAtivos(limit = 500): Promise<EventoListItem[]> {
    const [planejamento, emAndamento] = await Promise.all([
      eventoRepository.findAndCountAll({ status: EVENTO_STATUS.PLANEJAMENTO }, 0, limit),
      eventoRepository.findAndCountAll({ status: EVENTO_STATUS.EM_ANDAMENTO }, 0, limit),
    ]);

    return [...planejamento.rows, ...emAndamento.rows].sort((a, b) => b.id - a.id);
  }

  async countByStatus(
    dataInicio?: string,
    dataFim?: string,
  ): Promise<Record<(typeof EVENTO_STATUS)[keyof typeof EVENTO_STATUS], number>> {
    return eventoRepository.countByStatus(dataInicio, dataFim);
  }

  async countByMonth(dataInicio: string, dataFim: string): Promise<Map<string, number>> {
    return eventoRepository.countByMonth(dataInicio, dataFim);
  }

  async update(id: number, data: UpdateEventoInput): Promise<EventoPublic> {
    const current = await this.findById(id);
    this.assertEditable(current);

    const dataInicio = data.data_inicio ?? current.data_inicio;
    const dataFim = data.data_fim ?? current.data_fim;
    this.assertDatasValidas(dataInicio, dataFim);

    const duracaoTipo =
      data.duracao_tipo !== undefined
        ? data.duracao_tipo
        : data.data_inicio !== undefined || data.data_fim !== undefined
          ? resolveDuracaoTipo(dataInicio, dataFim, current.duracao_tipo)
          : undefined;

    const payload: UpdateEventoInput & { duracao_tipo?: typeof duracaoTipo } = { ...data };
    if (duracaoTipo !== undefined) {
      payload.duracao_tipo = duracaoTipo;
    }

    const updated = await sequelize.transaction((transaction) =>
      eventoRepository.update(id, payload, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Evento não encontrado');
    }

    return updated;
  }

  async delete(id: number): Promise<void> {
    const evento = await this.findById(id);

    if (!DELETABLE_STATUSES.has(evento.status)) {
      throw new AppError(409, 'Somente eventos em planejamento podem ser excluídos');
    }

    const deleted = await sequelize.transaction((transaction) =>
      eventoRepository.delete(id, transaction),
    );

    if (!deleted) {
      throw new AppError(404, 'Evento não encontrado');
    }
  }

  async cancelar(id: number): Promise<EventoPublic> {
    const current = await this.findById(id);

    if (current.status === EVENTO_STATUS.CANCELADO) {
      throw new AppError(409, 'Evento já está cancelado');
    }

    if (!CANCELLABLE_STATUSES.has(current.status)) {
      throw new AppError(409, 'Evento não pode ser cancelado neste status');
    }

    const updated = await sequelize.transaction((transaction) =>
      eventoRepository.update(id, { status: EVENTO_STATUS.CANCELADO }, transaction),
    );

    if (!updated) {
      throw new AppError(404, 'Evento não encontrado');
    }

    return updated;
  }

  private assertEditable(evento: EventoPublic): void {
    if (!EDITABLE_STATUSES.has(evento.status)) {
      throw new AppError(409, 'Evento não pode ser alterado neste status');
    }
  }

  assertCronogramaEditable(evento: EventoPublic): void {
    this.assertEditable(evento);
  }

  assertBudgetEditable(evento: EventoPublic): void {
    this.assertEditable(evento);
  }

  assertMembrosEditable(evento: EventoPublic): void {
    this.assertEditable(evento);
  }

  assertFornecedoresEditable(evento: EventoPublic): void {
    this.assertEditable(evento);
  }

  private assertDatasValidas(dataInicio: Date, dataFim: Date): void {
    if (dataFim < dataInicio) {
      throw new AppError(400, 'data_fim deve ser igual ou posterior a data_inicio');
    }

    const days = differenceInCalendarDays(dataFim, dataInicio);
    if (days > MAX_EVENTO_DURACAO_DIAS) {
      throw new AppError(
        400,
        `Duração do evento excede o limite de ${MAX_EVENTO_DURACAO_DIAS} dias (RNF005)`,
      );
    }
  }
}

export const eventoService = new EventoService();
