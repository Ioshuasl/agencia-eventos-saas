import { Op, type Transaction, type WhereOptions } from 'sequelize';
import { Evento } from '../../eventos/models/evento_model.js';
import { Membro } from '../../users/models/membro_model.js';
import type { FinanceiroAlertaSaldoDevedor } from '../interfaces/financeiro_alerta_interface.js';
import type {
  CreatePagamentoMembroInput,
  GerarPagamentoMembroInput,
  ListPagamentosMembrosFilters,
  PagamentoMembroAttributes,
  PagamentoMembroPublic,
  UpdatePagamentoMembroInput,
} from '../interfaces/pagamento_membro_interface.js';
import { PagamentoMembro } from '../models/pagamento_membro_model.js';

type PagamentoMembroRow = InstanceType<typeof PagamentoMembro> & {
  membro?: InstanceType<typeof Membro> | null;
  evento?: InstanceType<typeof Evento> | null;
};

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toAttributes(row: InstanceType<typeof PagamentoMembro>): PagamentoMembroAttributes {
  const plain = row.get({ plain: true }) as PagamentoMembroAttributes;
  return {
    ...plain,
    valor_total: roundMoney(toNumber(plain.valor_total)),
    valor_pago: roundMoney(toNumber(plain.valor_pago)),
    saldo: roundMoney(toNumber(plain.saldo)),
  };
}

function toPublic(row: PagamentoMembroRow): PagamentoMembroPublic {
  const base = toAttributes(row);
  const membro = row.membro
    ? { id: row.membro.get('id') as number, nome: row.membro.get('nome') as string }
    : null;

  return { ...base, membro };
}

const includeDetails = [
  { model: Membro, as: 'membro', required: false, attributes: ['id', 'nome'] },
];

function buildListWhere(filters: ListPagamentosMembrosFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.evento_id !== undefined) {
    conditions.push({ evento_id: filters.evento_id });
  }
  if (filters.membro_id !== undefined) {
    conditions.push({ membro_id: filters.membro_id });
  }

  return conditions.length > 0 ? { [Op.and]: conditions } : {};
}

export class PagamentoMembroRepository {
  async findById(id: number, transaction?: Transaction): Promise<PagamentoMembroPublic | null> {
    const row = (await PagamentoMembro.findByPk(id, {
      include: includeDetails,
      transaction,
    })) as PagamentoMembroRow | null;

    return row ? toPublic(row) : null;
  }

  async findByMembroAndEvento(
    membroId: number,
    eventoId: number,
    transaction?: Transaction,
  ): Promise<PagamentoMembroPublic | null> {
    const row = (await PagamentoMembro.findOne({
      where: { membro_id: membroId, evento_id: eventoId },
      include: includeDetails,
      transaction,
    })) as PagamentoMembroRow | null;

    return row ? toPublic(row) : null;
  }

  async findAllByEventoId(eventoId: number): Promise<PagamentoMembroPublic[]> {
    const rows = await PagamentoMembro.findAll({
      where: { evento_id: eventoId },
      include: includeDetails,
      order: [['created_at', 'DESC']],
    });

    return (rows as PagamentoMembroRow[]).map(toPublic);
  }

  async sumSaldoDevedor(filters: ListPagamentosMembrosFilters): Promise<number> {
    const where = buildListWhere(filters);
    const total = await PagamentoMembro.sum('saldo', { where });
    return roundMoney(toNumber(total ?? 0));
  }

  async listSaldosDevedoresPendentes(): Promise<FinanceiroAlertaSaldoDevedor[]> {
    const rows = await PagamentoMembro.findAll({
      where: { saldo: { [Op.gt]: 0 } },
      include: [
        { model: Membro, as: 'membro', required: false, attributes: ['id', 'nome'] },
        { model: Evento, as: 'evento', required: false, attributes: ['id', 'nome'] },
      ],
      order: [
        ['saldo', 'DESC'],
        ['id', 'ASC'],
      ],
    });

    return (rows as PagamentoMembroRow[]).map((row) => {
      const attrs = toAttributes(row);
      return {
        pagamento_id: attrs.id,
        membro_id: attrs.membro_id,
        membro_nome: row.membro ? (row.membro.get('nome') as string) : null,
        evento_id: attrs.evento_id,
        evento_nome: row.evento ? (row.evento.get('nome') as string) : null,
        valor_total: attrs.valor_total,
        valor_pago: attrs.valor_pago,
        saldo: attrs.saldo,
      };
    });
  }

  async findAndCountAll(
    filters: ListPagamentosMembrosFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: PagamentoMembroPublic[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await PagamentoMembro.findAndCountAll({
      where,
      include: includeDetails,
      offset,
      limit,
      order: [['created_at', 'DESC']],
    });

    return {
      rows: (rows as PagamentoMembroRow[]).map(toPublic),
      count,
    };
  }

  async create(
    data: CreatePagamentoMembroInput,
    transaction: Transaction,
  ): Promise<PagamentoMembroPublic> {
    const valorTotal = roundMoney(data.valor_total);

    const row = await PagamentoMembro.create(
      {
        membro_id: data.membro_id,
        evento_id: data.evento_id,
        valor_total: valorTotal,
        valor_pago: 0,
        saldo: valorTotal,
      },
      { transaction },
    );

    const id = toAttributes(row).id;
    const created = await this.findById(id, transaction);
    if (!created) {
      throw new Error('Falha ao carregar pagamento de membro criado');
    }
    return created;
  }

  async createIfNotExists(
    data: GerarPagamentoMembroInput,
    transaction: Transaction,
  ): Promise<PagamentoMembroPublic | null> {
    const existing = await this.findByMembroAndEvento(data.membro_id, data.evento_id, transaction);
    if (existing) {
      return null;
    }

    return this.create(
      {
        membro_id: data.membro_id,
        evento_id: data.evento_id,
        valor_total: data.valor_total,
      },
      transaction,
    );
  }

  async update(
    id: number,
    data: UpdatePagamentoMembroInput,
    transaction: Transaction,
  ): Promise<PagamentoMembroPublic | null> {
    const current = await PagamentoMembro.findByPk(id, { transaction });
    if (!current) return null;

    const attrs = toAttributes(current);
    const payload: Partial<PagamentoMembroAttributes> = {};

    if (data.valor_total !== undefined) {
      const valorTotal = roundMoney(data.valor_total);
      payload.valor_total = valorTotal;
      payload.saldo = roundMoney(valorTotal - attrs.valor_pago);
    }

    if (Object.keys(payload).length > 0) {
      await PagamentoMembro.update(payload, { where: { id }, transaction });
    }

    return this.findById(id, transaction);
  }

  async registrarPagamento(
    id: number,
    valor: number,
    transaction: Transaction,
  ): Promise<PagamentoMembroPublic | null> {
    const current = await PagamentoMembro.findByPk(id, { transaction });
    if (!current) return null;

    const attrs = toAttributes(current);
    const incremento = roundMoney(valor);
    const novoValorPago = roundMoney(attrs.valor_pago + incremento);
    const novoSaldo = roundMoney(attrs.valor_total - novoValorPago);

    await PagamentoMembro.update(
      {
        valor_pago: novoValorPago,
        saldo: novoSaldo,
      },
      { where: { id }, transaction },
    );

    return this.findById(id, transaction);
  }
}

export const pagamentoMembroRepository = new PagamentoMembroRepository();
