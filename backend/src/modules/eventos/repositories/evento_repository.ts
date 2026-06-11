import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { Orcamento } from '../../orcamentos/models/orcamento_model.js';
import type {
  CreateEventoInput,
  EventoAttributes,
  EventoListItem,
  EventoPublic,
  ListEventosFilters,
  UpdateEventoInput,
} from '../interfaces/evento_interface.js';
import type { EventoStatus } from '../enum/index.js';
import { EventoStatusLog } from '../models/evento_status_log_model.js';
import { EventoCronogramaEtapa } from '../models/evento_cronograma_etapa_model.js';
import { EventoBudgetItem } from '../models/evento_budget_item_model.js';
import { Evento } from '../models/evento_model.js';

type EventoRow = InstanceType<typeof Evento> & {
  orcamento?: InstanceType<typeof Orcamento>;
};

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function toEventoAttributes(row: InstanceType<typeof Evento>): EventoAttributes {
  const plain = row.get({ plain: true }) as EventoAttributes;
  return {
    id: plain.id,
    orcamento_id: plain.orcamento_id,
    nome: plain.nome,
    descricao: plain.descricao,
    data_inicio: plain.data_inicio,
    data_fim: plain.data_fim,
    status: plain.status,
    duracao_tipo: plain.duracao_tipo,
    centro_custo_id: plain.centro_custo_id,
    valor_previsto: toNumber(plain.valor_previsto),
    valor_realizado: toNumber(plain.valor_realizado),
    created_at: plain.created_at,
    updated_at: plain.updated_at,
  };
}

function toPublic(row: EventoRow): EventoPublic {
  const base = toEventoAttributes(row);
  const orcamento = row.orcamento?.get({ plain: true }) as { cliente_id: number } | undefined;
  const clienteId = orcamento?.cliente_id;
  if (clienteId === undefined) {
    throw new Error('Evento sem orçamento associado');
  }
  return { ...base, cliente_id: clienteId };
}

const includeOrcamento = [{ model: Orcamento, as: 'orcamento', required: true }] as const;

function buildListWhere(filters: ListEventosFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.orcamento_id !== undefined) {
    conditions.push({ orcamento_id: filters.orcamento_id });
  }
  if (filters.status !== undefined) {
    conditions.push({ status: filters.status });
  }
  if (filters.search) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push({
      [Op.or]: [
        sequelize.where(sequelize.fn('lower', sequelize.col('Evento.nome')), { [Op.like]: term }),
        sequelize.where(sequelize.fn('lower', sequelize.col('Evento.descricao')), {
          [Op.like]: term,
        }),
      ],
    });
  }
  if (filters.cliente_id !== undefined) {
    conditions.push({ '$orcamento.cliente_id$': filters.cliente_id });
  }

  if (conditions.length === 0) return {};
  return { [Op.and]: conditions };
}

export class EventoRepository {
  async findById(id: number, transaction?: Transaction): Promise<EventoPublic | null> {
    const row = (await Evento.findByPk(id, {
      include: [...includeOrcamento],
      transaction,
    })) as EventoRow | null;
    return row ? toPublic(row) : null;
  }

  async findByOrcamentoId(
    orcamentoId: number,
    transaction?: Transaction,
  ): Promise<EventoPublic | null> {
    const row = (await Evento.findOne({
      where: { orcamento_id: orcamentoId },
      include: [...includeOrcamento],
      transaction,
    })) as EventoRow | null;
    return row ? toPublic(row) : null;
  }

  async findAndCountAll(
    filters: ListEventosFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: EventoListItem[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Evento.findAndCountAll({
      where,
      include: [...includeOrcamento],
      offset,
      limit,
      order: [['id', 'DESC']],
      distinct: true,
    });

    return {
      rows: (rows as EventoRow[]).map(toPublic),
      count,
    };
  }

  async create(
    data: CreateEventoInput & {
      status: EventoStatus;
      duracao_tipo: EventoAttributes['duracao_tipo'];
      valor_previsto: number;
      valor_realizado: number;
    },
    transaction: Transaction,
  ): Promise<EventoPublic> {
    const evento = await Evento.create(
      {
        orcamento_id: data.orcamento_id,
        nome: data.nome,
        descricao: data.descricao ?? null,
        data_inicio: data.data_inicio,
        data_fim: data.data_fim,
        status: data.status,
        duracao_tipo: data.duracao_tipo,
        valor_previsto: data.valor_previsto,
        valor_realizado: data.valor_realizado,
      },
      { transaction },
    );

    const eventoId = (evento.get({ plain: true }) as EventoAttributes).id;
    await this.appendStatusLog(eventoId, data.status, transaction);

    const created = await this.findById(eventoId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar evento criado');
    }
    return created;
  }

  async update(
    id: number,
    data: UpdateEventoInput & { duracao_tipo?: EventoAttributes['duracao_tipo'] },
    transaction?: Transaction,
  ): Promise<EventoPublic | null> {
    const row = await Evento.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<EventoAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome;
    if (data.descricao !== undefined) payload.descricao = data.descricao;
    if (data.data_inicio !== undefined) payload.data_inicio = data.data_inicio;
    if (data.data_fim !== undefined) payload.data_fim = data.data_fim;
    if (data.status !== undefined) payload.status = data.status;
    if (data.duracao_tipo !== undefined) payload.duracao_tipo = data.duracao_tipo;
    if (data.valor_previsto !== undefined) payload.valor_previsto = data.valor_previsto;
    if (data.valor_realizado !== undefined) payload.valor_realizado = data.valor_realizado;

    const previousStatus = row.get('status') as EventoStatus;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    if (data.status !== undefined && data.status !== previousStatus) {
      await this.appendStatusLog(id, data.status, transaction);
    }

    return this.findById(id, transaction);
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const row = await Evento.findByPk(id, { transaction });
    if (!row) return false;

    await EventoStatusLog.destroy({ where: { evento_id: id }, transaction });
    await EventoCronogramaEtapa.destroy({ where: { evento_id: id }, transaction });
    await EventoBudgetItem.destroy({ where: { evento_id: id }, transaction });
    const deleted = await Evento.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async appendStatusLog(
    eventoId: number,
    status: EventoStatus,
    transaction?: Transaction,
  ): Promise<void> {
    await EventoStatusLog.create(
      {
        evento_id: eventoId,
        status,
      },
      { transaction },
    );
  }
}

export const eventoRepository = new EventoRepository();
