import { Op, QueryTypes, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  RECEITA_PARCELA_STATUS,
  RECEITA_STATUS,
  type ReceitaParcelaStatus,
  type ReceitaStatus,
} from '../enum/index.js';
import type {
  CreateReceitaInput,
  ListReceitasFilters,
  ReceitaAttributes,
  ReceitaPublic,
  UpdateReceitaInput,
} from '../interfaces/receita_interface.js';
import type { FinanceiroAlertaParcela } from '../interfaces/financeiro_alerta_interface.js';
import type {
  CreateReceitaParcelaInput,
  ReceitaParcelaAttributes,
  UpdateReceitaParcelaInput,
} from '../interfaces/receita_parcela_interface.js';
import { ReceitaParcela } from '../models/receita_parcela_model.js';
import { Receita } from '../models/receita_model.js';

type ReceitaRow = InstanceType<typeof Receita> & {
  parcelas?: InstanceType<typeof ReceitaParcela>[];
};

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toParcelaAttributes(row: InstanceType<typeof ReceitaParcela>): ReceitaParcelaAttributes {
  const plain = row.get({ plain: true }) as ReceitaParcelaAttributes;
  return {
    ...plain,
    valor: roundMoney(toNumber(plain.valor)),
    vencimento: String(plain.vencimento),
  };
}

function toReceitaAttributes(row: InstanceType<typeof Receita>): ReceitaAttributes {
  const plain = row.get({ plain: true }) as ReceitaAttributes;
  return {
    ...plain,
    valor_total: roundMoney(toNumber(plain.valor_total)),
  };
}

function toPublic(row: ReceitaRow): ReceitaPublic {
  const base = toReceitaAttributes(row);
  const parcelas = (row.parcelas ?? []).map(toParcelaAttributes);
  return { ...base, parcelas };
}

const includeParcelas = [{ model: ReceitaParcela, as: 'parcelas', required: false }] as const;

function todayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysDateOnly(base: string, days: number): string {
  const date = new Date(`${base}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

type ParcelaAlertaRow = {
  parcela_id: number;
  receita_id: number;
  evento_id: number;
  evento_nome: string | null;
  cliente_id: number;
  cliente_nome: string | null;
  valor: string | number;
  vencimento: string;
  status: ReceitaParcelaStatus;
};

export function resolveParcelaStatus(
  status: ReceitaParcelaStatus,
  vencimento: string,
): ReceitaParcelaStatus {
  if (status === RECEITA_PARCELA_STATUS.PAGO) {
    return RECEITA_PARCELA_STATUS.PAGO;
  }
  if (vencimento < todayDateOnly()) {
    return RECEITA_PARCELA_STATUS.VENCIDO;
  }
  return RECEITA_PARCELA_STATUS.PENDENTE;
}

export function computeReceitaStatus(
  valorTotal: number,
  parcelas: ReceitaParcelaAttributes[],
  currentStatus: ReceitaStatus,
): ReceitaStatus {
  if (currentStatus === RECEITA_STATUS.CANCELADA) {
    return RECEITA_STATUS.CANCELADA;
  }

  if (parcelas.length === 0) {
    return RECEITA_STATUS.PENDENTE;
  }

  const paidTotal = roundMoney(
    parcelas
      .filter((p) => resolveParcelaStatus(p.status, p.vencimento) === RECEITA_PARCELA_STATUS.PAGO)
      .reduce((sum, p) => sum + p.valor, 0),
  );

  if (paidTotal >= valorTotal) {
    return RECEITA_STATUS.QUITADA;
  }
  if (paidTotal > 0) {
    return RECEITA_STATUS.PARCIAL;
  }
  return RECEITA_STATUS.PENDENTE;
}

function buildListWhere(filters: ListReceitasFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.evento_id !== undefined) {
    conditions.push({ evento_id: filters.evento_id });
  }
  if (filters.cliente_id !== undefined) {
    conditions.push({ cliente_id: filters.cliente_id });
  }
  if (filters.status !== undefined) {
    conditions.push({ status: filters.status });
  }

  return conditions.length > 0 ? { [Op.and]: conditions } : {};
}

export class ReceitaRepository {
  async syncOverdueParcelas(receitaId: number, transaction?: Transaction): Promise<void> {
    const today = todayDateOnly();
    await ReceitaParcela.update(
      { status: RECEITA_PARCELA_STATUS.VENCIDO },
      {
        where: {
          receita_id: receitaId,
          status: RECEITA_PARCELA_STATUS.PENDENTE,
          vencimento: { [Op.lt]: today },
        },
        transaction,
      },
    );
  }

  async syncAllOverdueParcelas(transaction?: Transaction): Promise<void> {
    const today = todayDateOnly();
    await ReceitaParcela.update(
      { status: RECEITA_PARCELA_STATUS.VENCIDO },
      {
        where: {
          status: RECEITA_PARCELA_STATUS.PENDENTE,
          vencimento: { [Op.lt]: today },
        },
        transaction,
      },
    );
  }

  async listParcelasAlerta(
    diasAntecedencia: number,
    transaction?: Transaction,
  ): Promise<FinanceiroAlertaParcela[]> {
    await this.syncAllOverdueParcelas(transaction);

    const limite = addDaysDateOnly(todayDateOnly(), diasAntecedencia);
    const rows = await sequelize.query<ParcelaAlertaRow>(
      `
      SELECT
        rp.id AS parcela_id,
        rp.receita_id,
        r.evento_id,
        e.nome AS evento_nome,
        r.cliente_id,
        COALESCE(cpf.nome, pj.razao_social) AS cliente_nome,
        rp.valor,
        rp.vencimento::text AS vencimento,
        rp.status::text AS status
      FROM receita_parcelas rp
      INNER JOIN receitas r ON r.id = rp.receita_id
      LEFT JOIN eventos e ON e.id = r.evento_id
      LEFT JOIN clientes c ON c.id = r.cliente_id
      LEFT JOIN clientes_pf cpf ON cpf.cliente_id = c.id
      LEFT JOIN clientes_pj pj ON pj.cliente_id = c.id
      WHERE r.status <> :receitaCancelada
        AND rp.status IN (:statusPendente, :statusVencido)
        AND rp.vencimento <= :limite
      ORDER BY rp.vencimento ASC, rp.id ASC
      `,
      {
        replacements: {
          receitaCancelada: RECEITA_STATUS.CANCELADA,
          statusPendente: RECEITA_PARCELA_STATUS.PENDENTE,
          statusVencido: RECEITA_PARCELA_STATUS.VENCIDO,
          limite,
        },
        type: QueryTypes.SELECT,
        transaction,
      },
    );

    return rows.map((row) => ({
      parcela_id: row.parcela_id,
      receita_id: row.receita_id,
      evento_id: row.evento_id,
      evento_nome: row.evento_nome,
      cliente_id: row.cliente_id,
      cliente_nome: row.cliente_nome,
      valor: roundMoney(toNumber(row.valor)),
      vencimento: String(row.vencimento),
      status: row.status,
    }));
  }

  async syncReceitaStatus(receitaId: number, transaction?: Transaction): Promise<void> {
    const row = (await Receita.findByPk(receitaId, {
      include: [...includeParcelas],
      transaction,
    })) as ReceitaRow | null;

    if (!row) return;

    const receita = toReceitaAttributes(row);
    if (receita.status === RECEITA_STATUS.CANCELADA) return;

    const parcelas = (row.parcelas ?? []).map(toParcelaAttributes);
    const nextStatus = computeReceitaStatus(receita.valor_total, parcelas, receita.status);

    if (nextStatus !== receita.status) {
      await Receita.update({ status: nextStatus }, { where: { id: receitaId }, transaction });
    }
  }

  async findById(id: number, transaction?: Transaction): Promise<ReceitaPublic | null> {
    await this.syncOverdueParcelas(id, transaction);
    await this.syncReceitaStatus(id, transaction);

    const row = (await Receita.findByPk(id, {
      include: [...includeParcelas],
      transaction,
    })) as ReceitaRow | null;

    return row ? toPublic(row) : null;
  }

  async findActiveByEventoId(
    eventoId: number,
    excludeReceitaId?: number,
    transaction?: Transaction,
  ): Promise<ReceitaAttributes | null> {
    const where: WhereOptions = {
      evento_id: eventoId,
      status: { [Op.ne]: RECEITA_STATUS.CANCELADA },
    };
    if (excludeReceitaId !== undefined) {
      where.id = { [Op.ne]: excludeReceitaId };
    }

    const row = await Receita.findOne({ where, transaction });
    return row ? toReceitaAttributes(row) : null;
  }

  async findAllByEventoId(eventoId: number): Promise<ReceitaPublic[]> {
    const rows = await Receita.findAll({
      where: {
        evento_id: eventoId,
        status: { [Op.ne]: RECEITA_STATUS.CANCELADA },
      },
      include: [...includeParcelas],
      order: [['created_at', 'DESC']],
    });

    const publicRows: ReceitaPublic[] = [];
    for (const row of rows as ReceitaRow[]) {
      const id = toReceitaAttributes(row).id;
      const synced = await this.findById(id);
      if (synced) publicRows.push(synced);
    }

    return publicRows;
  }

  async findAndCountAll(
    filters: ListReceitasFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: ReceitaPublic[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Receita.findAndCountAll({
      where,
      include: [...includeParcelas],
      offset,
      limit,
      order: [['created_at', 'DESC']],
    });

    const publicRows: ReceitaPublic[] = [];
    for (const row of rows as ReceitaRow[]) {
      const id = toReceitaAttributes(row).id;
      const synced = await this.findById(id);
      if (synced) publicRows.push(synced);
    }

    return { rows: publicRows, count };
  }

  async create(data: CreateReceitaInput, transaction: Transaction): Promise<ReceitaPublic> {
    const row = await Receita.create(
      {
        evento_id: data.evento_id,
        cliente_id: data.cliente_id,
        orcamento_id: data.orcamento_id ?? null,
        valor_total: roundMoney(data.valor_total),
        status: RECEITA_STATUS.PENDENTE,
      },
      { transaction },
    );

    const receitaId = toReceitaAttributes(row).id;

    if (data.parcelas?.length) {
      await ReceitaParcela.bulkCreate(
        data.parcelas.map((parcela) => ({
          receita_id: receitaId,
          valor: roundMoney(parcela.valor),
          vencimento: parcela.vencimento,
          status: RECEITA_PARCELA_STATUS.PENDENTE,
          categoria_id: parcela.categoria_id ?? null,
        })),
        { transaction },
      );
    }

    await this.syncOverdueParcelas(receitaId, transaction);
    await this.syncReceitaStatus(receitaId, transaction);

    const created = await this.findById(receitaId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar receita criada');
    }
    return created;
  }

  async update(
    id: number,
    data: UpdateReceitaInput,
    transaction: Transaction,
  ): Promise<ReceitaPublic | null> {
    const payload: Partial<ReceitaAttributes> = {};
    if (data.valor_total !== undefined) {
      payload.valor_total = roundMoney(data.valor_total);
    }
    if (data.status !== undefined) {
      payload.status = data.status;
    }

    if (Object.keys(payload).length > 0) {
      await Receita.update(payload, { where: { id }, transaction });
    }

    if (data.status !== RECEITA_STATUS.CANCELADA) {
      await this.syncReceitaStatus(id, transaction);
    }

    return this.findById(id, transaction);
  }

  async findParcelaById(
    receitaId: number,
    parcelaId: number,
    transaction?: Transaction,
  ): Promise<ReceitaParcelaAttributes | null> {
    await this.syncOverdueParcelas(receitaId, transaction);

    const row = await ReceitaParcela.findOne({
      where: { id: parcelaId, receita_id: receitaId },
      transaction,
    });

    return row ? toParcelaAttributes(row) : null;
  }

  async listParcelas(
    receitaId: number,
    transaction?: Transaction,
  ): Promise<ReceitaParcelaAttributes[]> {
    await this.syncOverdueParcelas(receitaId, transaction);

    const rows = await ReceitaParcela.findAll({
      where: { receita_id: receitaId },
      order: [['vencimento', 'ASC']],
      transaction,
    });

    return rows.map(toParcelaAttributes);
  }

  async createParcela(
    receitaId: number,
    data: CreateReceitaParcelaInput,
    transaction: Transaction,
  ): Promise<ReceitaParcelaAttributes> {
    const row = await ReceitaParcela.create(
      {
        receita_id: receitaId,
        valor: roundMoney(data.valor),
        vencimento: data.vencimento,
        status: RECEITA_PARCELA_STATUS.PENDENTE,
        categoria_id: data.categoria_id ?? null,
      },
      { transaction },
    );

    await this.syncOverdueParcelas(receitaId, transaction);
    await this.syncReceitaStatus(receitaId, transaction);

    return toParcelaAttributes(row);
  }

  async updateParcela(
    receitaId: number,
    parcelaId: number,
    data: UpdateReceitaParcelaInput,
    transaction: Transaction,
  ): Promise<ReceitaParcelaAttributes | null> {
    const row = await ReceitaParcela.findOne({
      where: { id: parcelaId, receita_id: receitaId },
      transaction,
    });
    if (!row) return null;

    const payload: Partial<ReceitaParcelaAttributes> = {};
    if (data.valor !== undefined) payload.valor = roundMoney(data.valor);
    if (data.vencimento !== undefined) payload.vencimento = data.vencimento;
    if (data.status !== undefined) payload.status = data.status;
    if (data.categoria_id !== undefined) payload.categoria_id = data.categoria_id;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    await this.syncOverdueParcelas(receitaId, transaction);
    await this.syncReceitaStatus(receitaId, transaction);

    return this.findParcelaById(receitaId, parcelaId, transaction);
  }

  async markParcelaPaga(
    receitaId: number,
    parcelaId: number,
    transaction: Transaction,
  ): Promise<ReceitaParcelaAttributes | null> {
    return this.updateParcela(
      receitaId,
      parcelaId,
      { status: RECEITA_PARCELA_STATUS.PAGO },
      transaction,
    );
  }

  async sumParcelasValor(receitaId: number, transaction?: Transaction): Promise<number> {
    const rows = await ReceitaParcela.findAll({
      where: { receita_id: receitaId },
      transaction,
    });
    return roundMoney(rows.reduce((sum, row) => sum + toNumber(row.get('valor')), 0));
  }

  async deleteParcela(
    receitaId: number,
    parcelaId: number,
    transaction: Transaction,
  ): Promise<boolean> {
    const deleted = await ReceitaParcela.destroy({
      where: { id: parcelaId, receita_id: receitaId },
      transaction,
    });

    if (deleted > 0) {
      await this.syncReceitaStatus(receitaId, transaction);
    }

    return deleted > 0;
  }
}

export const receitaRepository = new ReceitaRepository();
