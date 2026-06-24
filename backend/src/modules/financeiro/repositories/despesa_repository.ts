import { Op, type Transaction, type WhereOptions } from 'sequelize';
import { Fornecedor } from '../../fornecedores/models/fornecedor_model.js';
import { Membro } from '../../users/models/membro_model.js';
import { DESPESA_STATUS } from '../enum/index.js';
import type {
  CreateDespesaInput,
  DespesaAttributes,
  DespesaPublic,
  ListDespesasFilters,
  UpdateDespesaInput,
} from '../interfaces/despesa_interface.js';
import { Despesa } from '../models/despesa_model.js';

type DespesaRow = InstanceType<typeof Despesa> & {
  membro?: InstanceType<typeof Membro> | null;
  fornecedor?: InstanceType<typeof Fornecedor> | null;
};

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toAttributes(row: InstanceType<typeof Despesa>): DespesaAttributes {
  const plain = row.get({ plain: true }) as DespesaAttributes;
  return {
    ...plain,
    valor: roundMoney(toNumber(plain.valor)),
  };
}

function toPublic(row: DespesaRow): DespesaPublic {
  const base = toAttributes(row);
  const membro = row.membro
    ? { id: row.membro.get('id') as number, nome: row.membro.get('nome') as string }
    : null;
  const fornecedor = row.fornecedor
    ? { id: row.fornecedor.get('id') as number, nome: row.fornecedor.get('nome') as string }
    : null;

  return { ...base, membro, fornecedor };
}

const includeDetails = [
  { model: Membro, as: 'membro', required: false, attributes: ['id', 'nome'] },
  { model: Fornecedor, as: 'fornecedor', required: false, attributes: ['id', 'nome'] },
];

function buildListWhere(filters: ListDespesasFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.evento_id !== undefined) {
    conditions.push({ evento_id: filters.evento_id });
  }
  if (filters.tipo !== undefined) {
    conditions.push({ tipo: filters.tipo });
  }
  if (filters.status !== undefined) {
    conditions.push({ status: filters.status });
  }
  if (filters.membro_id !== undefined) {
    conditions.push({ membro_id: filters.membro_id });
  }
  if (filters.fornecedor_id !== undefined) {
    conditions.push({ fornecedor_id: filters.fornecedor_id });
  }

  return conditions.length > 0 ? { [Op.and]: conditions } : {};
}

export class DespesaRepository {
  async findById(id: number, transaction?: Transaction): Promise<DespesaPublic | null> {
    const row = (await Despesa.findByPk(id, {
      include: includeDetails,
      transaction,
    })) as DespesaRow | null;

    return row ? toPublic(row) : null;
  }

  async findAllByEventoId(eventoId: number): Promise<DespesaPublic[]> {
    const rows = await Despesa.findAll({
      where: {
        evento_id: eventoId,
        status: { [Op.ne]: DESPESA_STATUS.CANCELADA },
      },
      include: includeDetails,
      order: [['created_at', 'DESC']],
    });

    return (rows as DespesaRow[]).map(toPublic);
  }

  async findAndCountAll(
    filters: ListDespesasFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: DespesaPublic[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Despesa.findAndCountAll({
      where,
      include: includeDetails,
      offset,
      limit,
      order: [['created_at', 'DESC']],
    });

    return {
      rows: (rows as DespesaRow[]).map(toPublic),
      count,
    };
  }

  async create(data: CreateDespesaInput, transaction: Transaction): Promise<DespesaPublic> {
    const row = await Despesa.create(
      {
        evento_id: data.evento_id ?? null,
        tipo: data.tipo,
        descricao: data.descricao.trim(),
        valor: roundMoney(data.valor),
        status: DESPESA_STATUS.PENDENTE,
        categoria_id: data.categoria_id ?? null,
        comprovante_url: data.comprovante_url ?? null,
        membro_id: data.membro_id ?? null,
        fornecedor_id: data.fornecedor_id ?? null,
      },
      { transaction },
    );

    const id = toAttributes(row).id;
    const created = await this.findById(id, transaction);
    if (!created) {
      throw new Error('Falha ao carregar despesa criada');
    }
    return created;
  }

  async update(
    id: number,
    data: UpdateDespesaInput,
    transaction: Transaction,
  ): Promise<DespesaPublic | null> {
    const payload: Partial<DespesaAttributes> = {};
    if (data.descricao !== undefined) payload.descricao = data.descricao.trim();
    if (data.valor !== undefined) payload.valor = roundMoney(data.valor);
    if (data.status !== undefined) payload.status = data.status;
    if (data.categoria_id !== undefined) payload.categoria_id = data.categoria_id;
    if (data.comprovante_url !== undefined) payload.comprovante_url = data.comprovante_url;

    if (Object.keys(payload).length > 0) {
      await Despesa.update(payload, { where: { id }, transaction });
    }

    return this.findById(id, transaction);
  }

  async setStatus(
    id: number,
    status: DespesaAttributes['status'],
    transaction: Transaction,
  ): Promise<DespesaPublic | null> {
    await Despesa.update({ status }, { where: { id }, transaction });
    return this.findById(id, transaction);
  }
}

export const despesaRepository = new DespesaRepository();
