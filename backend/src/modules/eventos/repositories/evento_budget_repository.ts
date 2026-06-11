import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type {
  CentroCustoAttributes,
  CreateCentroCustoInput,
  CreateEventoBudgetItemInput,
  EventoBudgetItemAttributes,
  EventoBudgetItemPublic,
  EventoBudgetPorCentroCusto,
  ListCentrosCustoFilters,
  UpdateCentroCustoInput,
  UpdateEventoBudgetItemInput,
} from '../interfaces/evento_budget_interface.js';
import { CentroCusto } from '../models/centro_custo_model.js';
import { EventoBudgetItem } from '../models/evento_budget_item_model.js';
import { Evento } from '../models/evento_model.js';

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toCentroAttributes(row: InstanceType<typeof CentroCusto>): CentroCustoAttributes {
  return row.get({ plain: true }) as CentroCustoAttributes;
}

type BudgetItemRow = InstanceType<typeof EventoBudgetItem> & {
  centro_custo?: InstanceType<typeof CentroCusto>;
};

function toBudgetItemPublic(row: BudgetItemRow): EventoBudgetItemPublic {
  const plain = row.get({ plain: true }) as EventoBudgetItemAttributes & {
    centro_custo?: Pick<CentroCustoAttributes, 'id' | 'nome'>;
  };

  return {
    id: plain.id,
    evento_id: plain.evento_id,
    centro_custo_id: plain.centro_custo_id,
    descricao: plain.descricao,
    valor_previsto: toNumber(plain.valor_previsto),
    valor_realizado: toNumber(plain.valor_realizado),
    created_at: plain.created_at,
    updated_at: plain.updated_at,
    centro_custo: plain.centro_custo ?? null,
  };
}

export class EventoBudgetRepository {
  async findCentroById(id: number): Promise<CentroCustoAttributes | null> {
    const row = await CentroCusto.findByPk(id);
    return row ? toCentroAttributes(row) : null;
  }

  async findCentroByNome(nome: string, excludeId?: number): Promise<CentroCustoAttributes | null> {
    const where: Record<string, unknown> = {
      nome: { [Op.iLike]: nome.trim() },
    };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await CentroCusto.findOne({ where });
    return row ? toCentroAttributes(row) : null;
  }

  async listCentros(
    filters: ListCentrosCustoFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: CentroCustoAttributes[]; count: number }> {
    const conditions: WhereOptions[] = [];
    if (filters.ativo !== undefined) {
      conditions.push({ ativo: filters.ativo });
    }
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push({
        [Op.or]: [
          sequelize.where(sequelize.fn('lower', sequelize.col('nome')), { [Op.like]: term }),
          sequelize.where(sequelize.fn('lower', sequelize.col('descricao')), { [Op.like]: term }),
        ],
      });
    }

    const where: WhereOptions = conditions.length > 0 ? { [Op.and]: conditions } : {};

    const { rows, count } = await CentroCusto.findAndCountAll({
      where,
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return { rows: rows.map(toCentroAttributes), count };
  }

  async createCentro(data: CreateCentroCustoInput): Promise<CentroCustoAttributes> {
    const row = await CentroCusto.create({
      nome: data.nome.trim(),
      descricao: data.descricao ?? null,
      ativo: data.ativo ?? true,
    });
    return toCentroAttributes(row);
  }

  async updateCentro(
    id: number,
    data: UpdateCentroCustoInput,
  ): Promise<CentroCustoAttributes | null> {
    const row = await CentroCusto.findByPk(id);
    if (!row) return null;

    const payload: Partial<CentroCustoAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome.trim();
    if (data.descricao !== undefined) payload.descricao = data.descricao;
    if (data.ativo !== undefined) payload.ativo = data.ativo;

    if (Object.keys(payload).length > 0) {
      await row.update(payload);
    }

    return toCentroAttributes(row);
  }

  async deleteCentro(id: number): Promise<boolean> {
    const deleted = await CentroCusto.destroy({ where: { id } });
    return deleted > 0;
  }

  async countCentroUsage(id: number): Promise<number> {
    const [eventos, itens] = await Promise.all([
      Evento.count({ where: { centro_custo_id: id } }),
      EventoBudgetItem.count({ where: { centro_custo_id: id } }),
    ]);
    return eventos + itens;
  }

  async findItemsByEventoId(eventoId: number): Promise<EventoBudgetItemPublic[]> {
    const rows = (await EventoBudgetItem.findAll({
      where: { evento_id: eventoId },
      include: [{ model: CentroCusto, as: 'centro_custo', required: false }],
      order: [['id', 'ASC']],
    })) as BudgetItemRow[];

    return rows.map(toBudgetItemPublic);
  }

  async findItemById(
    id: number,
    eventoId: number,
    transaction?: Transaction,
  ): Promise<EventoBudgetItemPublic | null> {
    const row = (await EventoBudgetItem.findOne({
      where: { id, evento_id: eventoId },
      include: [{ model: CentroCusto, as: 'centro_custo', required: false }],
      transaction,
    })) as BudgetItemRow | null;

    return row ? toBudgetItemPublic(row) : null;
  }

  async createItem(
    eventoId: number,
    data: CreateEventoBudgetItemInput,
    transaction?: Transaction,
  ): Promise<EventoBudgetItemPublic> {
    const row = await EventoBudgetItem.create(
      {
        evento_id: eventoId,
        centro_custo_id: data.centro_custo_id ?? null,
        descricao: data.descricao.trim(),
        valor_previsto: data.valor_previsto,
        valor_realizado: data.valor_realizado ?? 0,
      },
      { transaction },
    );

    const loaded = await this.findItemById(
      (row.get({ plain: true }) as EventoBudgetItemAttributes).id,
      eventoId,
      transaction,
    );
    if (!loaded) {
      throw new Error('Falha ao carregar item de budget criado');
    }
    return loaded;
  }

  async updateItem(
    id: number,
    data: UpdateEventoBudgetItemInput,
    transaction?: Transaction,
  ): Promise<EventoBudgetItemPublic | null> {
    const row = await EventoBudgetItem.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<EventoBudgetItemAttributes> = {};
    if (data.descricao !== undefined) payload.descricao = data.descricao.trim();
    if (data.valor_previsto !== undefined) payload.valor_previsto = data.valor_previsto;
    if (data.valor_realizado !== undefined) payload.valor_realizado = data.valor_realizado;
    if (data.centro_custo_id !== undefined) payload.centro_custo_id = data.centro_custo_id;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    const eventoId = row.get('evento_id') as number;
    return this.findItemById(id, eventoId, transaction);
  }

  async deleteItem(id: number, eventoId: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await EventoBudgetItem.destroy({
      where: { id, evento_id: eventoId },
      transaction,
    });
    return deleted > 0;
  }

  async deleteItemsByEventoId(eventoId: number, transaction?: Transaction): Promise<void> {
    await EventoBudgetItem.destroy({ where: { evento_id: eventoId }, transaction });
  }

  async sumValoresByEventoId(
    eventoId: number,
    transaction?: Transaction,
  ): Promise<{ valor_previsto: number; valor_realizado: number }> {
    const rows = await EventoBudgetItem.findAll({
      where: { evento_id: eventoId },
      attributes: ['valor_previsto', 'valor_realizado'],
      transaction,
    });

    let valorPrevisto = 0;
    let valorRealizado = 0;
    for (const row of rows) {
      valorPrevisto += toNumber(row.get('valor_previsto'));
      valorRealizado += toNumber(row.get('valor_realizado'));
    }

    return {
      valor_previsto: roundMoney(valorPrevisto),
      valor_realizado: roundMoney(valorRealizado),
    };
  }

  async syncEventoTotais(eventoId: number, transaction?: Transaction): Promise<void> {
    const totals = await this.sumValoresByEventoId(eventoId, transaction);
    await Evento.update(
      {
        valor_previsto: totals.valor_previsto,
        valor_realizado: totals.valor_realizado,
      },
      { where: { id: eventoId }, transaction },
    );
  }

  buildPorCentroCusto(itens: EventoBudgetItemPublic[]): EventoBudgetPorCentroCusto[] {
    const map = new Map<string, EventoBudgetPorCentroCusto>();

    for (const item of itens) {
      const key = item.centro_custo_id == null ? 'null' : String(item.centro_custo_id);
      const current = map.get(key) ?? {
        centro_custo_id: item.centro_custo_id,
        centro_custo_nome: item.centro_custo?.nome ?? null,
        valor_previsto: 0,
        valor_realizado: 0,
        variacao: 0,
      };

      current.valor_previsto = roundMoney(current.valor_previsto + item.valor_previsto);
      current.valor_realizado = roundMoney(current.valor_realizado + item.valor_realizado);
      current.variacao = roundMoney(current.valor_realizado - current.valor_previsto);
      map.set(key, current);
    }

    return [...map.values()].sort((a, b) =>
      (a.centro_custo_nome ?? '').localeCompare(b.centro_custo_nome ?? ''),
    );
  }
}

export const eventoBudgetRepository = new EventoBudgetRepository();
