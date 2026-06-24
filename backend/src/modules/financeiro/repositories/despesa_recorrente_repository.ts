import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type {
  CreateDespesaRecorrenteInput,
  DespesaRecorrenteAttributes,
  ListDespesasRecorrentesFilters,
  UpdateDespesaRecorrenteInput,
} from '../interfaces/despesa_recorrente_interface.js';
import { DespesaRecorrente } from '../models/despesa_recorrente_model.js';

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toAttributes(row: InstanceType<typeof DespesaRecorrente>): DespesaRecorrenteAttributes {
  const plain = row.get({ plain: true }) as DespesaRecorrenteAttributes;
  return {
    ...plain,
    valor: roundMoney(toNumber(plain.valor)),
  };
}

export class DespesaRecorrenteRepository {
  async findById(
    id: number,
    transaction?: Transaction,
  ): Promise<DespesaRecorrenteAttributes | null> {
    const row = await DespesaRecorrente.findByPk(id, { transaction });
    return row ? toAttributes(row) : null;
  }

  async findAndCountAll(
    filters: ListDespesasRecorrentesFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: DespesaRecorrenteAttributes[]; count: number }> {
    const conditions: WhereOptions[] = [];

    if (filters.periodicidade !== undefined) {
      conditions.push({ periodicidade: filters.periodicidade });
    }

    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push(
        sequelize.where(sequelize.fn('lower', sequelize.col('descricao')), { [Op.like]: term }),
      );
    }

    const where = conditions.length > 0 ? { [Op.and]: conditions } : {};

    const { rows, count } = await DespesaRecorrente.findAndCountAll({
      where,
      offset,
      limit,
      order: [['created_at', 'DESC']],
    });

    return {
      rows: rows.map(toAttributes),
      count,
    };
  }

  async create(
    data: CreateDespesaRecorrenteInput,
    transaction: Transaction,
  ): Promise<DespesaRecorrenteAttributes> {
    const row = await DespesaRecorrente.create(
      {
        descricao: data.descricao.trim(),
        valor: roundMoney(data.valor),
        periodicidade: data.periodicidade,
      },
      { transaction },
    );

    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateDespesaRecorrenteInput,
    transaction: Transaction,
  ): Promise<DespesaRecorrenteAttributes | null> {
    const payload: Partial<DespesaRecorrenteAttributes> = {};
    if (data.descricao !== undefined) payload.descricao = data.descricao.trim();
    if (data.valor !== undefined) payload.valor = roundMoney(data.valor);
    if (data.periodicidade !== undefined) payload.periodicidade = data.periodicidade;

    if (Object.keys(payload).length > 0) {
      await DespesaRecorrente.update(payload, { where: { id }, transaction });
    }

    return this.findById(id, transaction);
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await DespesaRecorrente.destroy({ where: { id }, transaction });
    return deleted > 0;
  }
}

export const despesaRecorrenteRepository = new DespesaRecorrenteRepository();
