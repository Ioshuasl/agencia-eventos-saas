import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { Endereco } from '../../enderecos/models/endereco_model.js';
import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import type {
  CreateFornecedorInput,
  FornecedorAttributes,
  FornecedorPublic,
  ListFornecedoresFilters,
  UpdateFornecedorInput,
} from '../interfaces/fornecedor_interface.js';
import { Fornecedor } from '../models/fornecedor_model.js';

type FornecedorRow = InstanceType<typeof Fornecedor> & {
  endereco?: InstanceType<typeof Endereco> | null;
};

function toNumber(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return null;
}

function toFornecedorAttributes(row: InstanceType<typeof Fornecedor>): FornecedorAttributes {
  const plain = row.get({ plain: true }) as FornecedorAttributes;
  return {
    ...plain,
    nota_media: toNumber(plain.nota_media),
  };
}

function toPublic(row: FornecedorRow): FornecedorPublic {
  const base = toFornecedorAttributes(row);
  const endereco = row.endereco
    ? (row.endereco.get({ plain: true }) as EnderecoAttributes)
    : null;

  return {
    ...base,
    endereco,
  };
}

const includeDetails = [{ model: Endereco, as: 'endereco', required: false }] as const;

function buildListWhere(filters: ListFornecedoresFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.ativo !== undefined) {
    conditions.push({ ativo: filters.ativo });
  }

  if (filters.search) {
    const raw = filters.search.trim();
    const term = `%${raw.toLowerCase()}%`;
    const digits = raw.replace(/\D/g, '');
    const or: WhereOptions[] = [
      sequelize.where(sequelize.fn('lower', sequelize.col('Fornecedor.nome')), { [Op.like]: term }),
      sequelize.where(sequelize.fn('lower', sequelize.col('Fornecedor.email')), { [Op.like]: term }),
    ];

    if (digits.length > 0) {
      or.push({ cnpj: { [Op.like]: `%${digits}%` } });
    }

    conditions.push({ [Op.or]: or });
  }

  return conditions.length > 0 ? { [Op.and]: conditions } : {};
}

export class FornecedorRepository {
  async findById(id: number, transaction?: Transaction): Promise<FornecedorPublic | null> {
    const row = (await Fornecedor.findByPk(id, {
      include: [...includeDetails],
      transaction,
    })) as FornecedorRow | null;

    return row ? toPublic(row) : null;
  }

  async findAndCountAll(
    filters: ListFornecedoresFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: FornecedorPublic[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Fornecedor.findAndCountAll({
      where,
      include: [...includeDetails],
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return {
      rows: (rows as FornecedorRow[]).map(toPublic),
      count,
    };
  }

  async findByUserId(userId: number): Promise<FornecedorAttributes | null> {
    const row = await Fornecedor.findOne({ where: { user_id: userId } });
    return row ? toFornecedorAttributes(row) : null;
  }

  async findByCnpj(cnpj: string, excludeFornecedorId?: number): Promise<FornecedorAttributes | null> {
    const row = await Fornecedor.findOne({ where: { cnpj } });
    if (!row) return null;

    const attrs = toFornecedorAttributes(row);
    if (excludeFornecedorId !== undefined && attrs.id === excludeFornecedorId) {
      return null;
    }

    return attrs;
  }

  async create(data: CreateFornecedorInput, transaction: Transaction): Promise<FornecedorPublic> {
    let endereco_id = data.endereco_id ?? null;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const row = await Fornecedor.create(
      {
        user_id: data.user_id ?? null,
        nome: data.nome.trim(),
        cnpj: data.cnpj,
        telefone: data.telefone ?? null,
        email: data.email ?? null,
        endereco_id,
        ativo: data.ativo ?? true,
      },
      { transaction },
    );

    const id = (row.get({ plain: true }) as FornecedorAttributes).id;
    const created = await this.findById(id, transaction);
    if (!created) {
      throw new Error('Falha ao carregar fornecedor criado');
    }
    return created;
  }

  async update(
    id: number,
    current: FornecedorPublic,
    data: UpdateFornecedorInput,
    transaction: Transaction,
  ): Promise<FornecedorPublic | null> {
    let endereco_id = data.endereco_id !== undefined ? data.endereco_id : current.endereco_id;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const payload: Partial<FornecedorAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome.trim();
    if (data.cnpj !== undefined) payload.cnpj = data.cnpj;
    if (data.telefone !== undefined) payload.telefone = data.telefone;
    if (data.email !== undefined) payload.email = data.email;
    if (data.ativo !== undefined) payload.ativo = data.ativo;
    if (data.user_id !== undefined) payload.user_id = data.user_id;
    if (data.endereco_id !== undefined || data.endereco) {
      payload.endereco_id = endereco_id;
    }

    if (Object.keys(payload).length > 0) {
      await Fornecedor.update(payload, { where: { id }, transaction });
    }

    return this.findById(id, transaction);
  }

  async delete(id: number, transaction: Transaction): Promise<boolean> {
    const deleted = await Fornecedor.destroy({ where: { id }, transaction });
    return deleted > 0;
  }
}

export const fornecedorRepository = new FornecedorRepository();
