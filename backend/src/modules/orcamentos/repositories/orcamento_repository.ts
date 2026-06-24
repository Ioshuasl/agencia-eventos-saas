import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { ORCAMENTO_STATUS } from '../enum/index.js';
import type {
  CreateOrcamentoInput,
  ListOrcamentosFilters,
  OrcamentoAttributes,
  OrcamentoListItem,
  OrcamentoPublic,
  UpdateOrcamentoInput,
} from '../interfaces/orcamento_interface.js';
import type {
  OrcamentoVersaoResumo,
  VersionarOrcamentoInput,
} from '../interfaces/orcamento_versao_interface.js';
import { OrcamentoItem } from '../models/orcamento_item_model.js';
import { Orcamento } from '../models/orcamento_model.js';

type OrcamentoRow = InstanceType<typeof Orcamento> & {
  itens?: InstanceType<typeof OrcamentoItem>[];
};

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function toOrcamentoAttributes(row: InstanceType<typeof Orcamento>): OrcamentoAttributes {
  const plain = row.get({ plain: true }) as OrcamentoAttributes;
  return {
    ...plain,
    valor_total: toNumber(plain.valor_total),
  };
}

function toPublic(row: OrcamentoRow): OrcamentoPublic {
  const base = toOrcamentoAttributes(row);
  const itens = (row.itens ?? []).map((item) => {
    const attrs = item.get({ plain: true });
    return {
      ...attrs,
      valor_unitario: toNumber(attrs.valor_unitario),
    };
  });

  return { ...base, itens };
}

const includeItens = [{ model: OrcamentoItem, as: 'itens', required: false }] as const;

function buildListWhere(filters: ListOrcamentosFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.cliente_id !== undefined) {
    conditions.push({ cliente_id: filters.cliente_id });
  }
  if (filters.status !== undefined) {
    conditions.push({ status: filters.status });
  }
  if (filters.orcamento_raiz_id !== undefined) {
    conditions.push({
      [Op.or]: [{ id: filters.orcamento_raiz_id }, { orcamento_raiz_id: filters.orcamento_raiz_id }],
    });
  }
  if (filters.search) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push({
      [Op.or]: [
        sequelize.where(sequelize.fn('lower', sequelize.col('nome_evento')), { [Op.like]: term }),
        sequelize.where(sequelize.fn('lower', sequelize.col('descricao')), { [Op.like]: term }),
      ],
    });
  }

  if (conditions.length === 0) return {};
  return { [Op.and]: conditions };
}

export class OrcamentoRepository {
  async findById(id: number, transaction?: Transaction): Promise<OrcamentoPublic | null> {
    const row = (await Orcamento.findByPk(id, {
      include: [...includeItens],
      transaction,
    })) as OrcamentoRow | null;
    return row ? toPublic(row) : null;
  }

  async findAndCountAll(
    filters: ListOrcamentosFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: OrcamentoListItem[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Orcamento.findAndCountAll({
      where,
      offset,
      limit,
      order: [['id', 'DESC']],
    });

    return {
      rows: rows.map(toOrcamentoAttributes),
      count,
    };
  }

  async create(data: CreateOrcamentoInput, transaction: Transaction): Promise<OrcamentoPublic> {
    const orcamento = await Orcamento.create(
      {
        cliente_id: data.cliente_id,
        nome_evento: data.nome_evento,
        descricao: data.descricao ?? null,
        valor_total: 0,
      },
      { transaction },
    );

    const orcamentoId = (orcamento.get({ plain: true }) as OrcamentoAttributes).id;

    if (data.itens?.length) {
      await OrcamentoItem.bulkCreate(
        data.itens.map((item) => ({
          orcamento_id: orcamentoId,
          descricao: item.descricao,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
        })),
        { transaction },
      );
      await this.recalculateTotal(orcamentoId, transaction);
    }

    const created = await this.findById(orcamentoId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar orçamento criado');
    }
    return created;
  }

  async update(
    id: number,
    data: UpdateOrcamentoInput,
    transaction?: Transaction,
  ): Promise<OrcamentoPublic | null> {
    const row = await Orcamento.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<OrcamentoAttributes> = {};
    if (data.cliente_id !== undefined) payload.cliente_id = data.cliente_id;
    if (data.nome_evento !== undefined) payload.nome_evento = data.nome_evento;
    if (data.descricao !== undefined) payload.descricao = data.descricao;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    return this.findById(id, transaction);
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const row = await Orcamento.findByPk(id, { transaction });
    if (!row) return false;

    await OrcamentoItem.destroy({ where: { orcamento_id: id }, transaction });
    const deleted = await Orcamento.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async recalculateTotal(orcamentoId: number, transaction?: Transaction): Promise<number> {
    const itens = await OrcamentoItem.findAll({
      where: { orcamento_id: orcamentoId },
      transaction,
    });

    const total = itens.reduce(
      (sum, item) => sum + toNumber(item.get('quantidade')) * toNumber(item.get('valor_unitario')),
      0,
    );

    const rounded = Math.round(total * 100) / 100;

    await Orcamento.update({ valor_total: rounded }, { where: { id: orcamentoId }, transaction });

    return rounded;
  }

  resolveRaizId(orcamento: Pick<OrcamentoAttributes, 'id' | 'orcamento_raiz_id'>): number {
    return orcamento.orcamento_raiz_id ?? orcamento.id;
  }

  async findMaxVersaoInChain(raizId: number, transaction?: Transaction): Promise<number> {
    const row = await Orcamento.findOne({
      where: {
        [Op.or]: [{ id: raizId }, { orcamento_raiz_id: raizId }],
      },
      attributes: ['versao'],
      order: [['versao', 'DESC']],
      transaction,
    });

    if (!row) return 1;
    return row.get('versao') as number;
  }

  async findVersoesResumoByRaiz(raizId: number): Promise<OrcamentoVersaoResumo[]> {
    const rows = await Orcamento.findAll({
      where: {
        [Op.or]: [{ id: raizId }, { orcamento_raiz_id: raizId }],
      },
      order: [['versao', 'ASC']],
    });

    return rows.map((row) => {
      const plain = row.get({ plain: true }) as OrcamentoAttributes;
      return {
        id: plain.id,
        orcamento_raiz_id: plain.orcamento_raiz_id,
        versao: plain.versao,
        status: plain.status,
        nome_evento: plain.nome_evento,
        valor_total: toNumber(plain.valor_total),
        aprovado_em: plain.aprovado_em,
        created_at: plain.created_at,
      };
    });
  }

  async createVersionFrom(
    source: OrcamentoPublic,
    overrides: VersionarOrcamentoInput,
    transaction: Transaction,
  ): Promise<OrcamentoPublic> {
    const raizId = this.resolveRaizId(source);
    const nextVersao = (await this.findMaxVersaoInChain(raizId, transaction)) + 1;

    const orcamento = await Orcamento.create(
      {
        cliente_id: source.cliente_id,
        nome_evento: overrides.nome_evento ?? source.nome_evento,
        descricao: overrides.descricao !== undefined ? overrides.descricao : source.descricao,
        valor_total: 0,
        status: ORCAMENTO_STATUS.RASCUNHO,
        versao: nextVersao,
        orcamento_raiz_id: raizId,
      },
      { transaction },
    );

    const newId = (orcamento.get({ plain: true }) as OrcamentoAttributes).id;

    if (source.itens.length > 0) {
      await OrcamentoItem.bulkCreate(
        source.itens.map((item) => ({
          orcamento_id: newId,
          descricao: item.descricao,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
        })),
        { transaction },
      );
      await this.recalculateTotal(newId, transaction);
    }

    const created = await this.findById(newId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar nova versão do orçamento');
    }
    return created;
  }

  async supersedeIfDraft(source: OrcamentoPublic, transaction: Transaction): Promise<void> {
    if (
      source.status === ORCAMENTO_STATUS.RASCUNHO ||
      source.status === ORCAMENTO_STATUS.PENDENTE
    ) {
      await Orcamento.update(
        { status: ORCAMENTO_STATUS.CANCELADO },
        { where: { id: source.id }, transaction },
      );
    }
  }

  async markAsApproved(id: number, transaction: Transaction): Promise<OrcamentoPublic> {
    const row = await Orcamento.findByPk(id, { transaction });
    if (!row) {
      throw new Error('Orçamento não encontrado na transação de aprovação');
    }

    await row.update(
      {
        status: ORCAMENTO_STATUS.APROVADO,
        aprovado_em: new Date(),
      },
      { transaction },
    );

    const approved = await this.findById(id, transaction);
    if (!approved) {
      throw new Error('Falha ao carregar orçamento aprovado');
    }
    return approved;
  }
}

export const orcamentoRepository = new OrcamentoRepository();
