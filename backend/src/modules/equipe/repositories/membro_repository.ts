import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { Endereco } from '../../enderecos/models/endereco_model.js';
import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import { Membro } from '../../users/models/membro_model.js';
import type { MembroAttributes } from '../../users/interfaces/membro_interface.js';
import type { FuncaoAttributes } from '../interfaces/funcao_interface.js';
import type {
  CreateMembroInput,
  ListMembrosFilters,
  MembroPublic,
  UpdateMembroInput,
} from '../interfaces/membro_interface.js';
import type { MembroTagAttributes } from '../interfaces/membro_tag_interface.js';
import { Funcao } from '../models/funcao_model.js';
import { MembroTag } from '../models/membro_tag_model.js';

type MembroRow = InstanceType<typeof Membro> & {
  endereco?: InstanceType<typeof Endereco> | null;
  funcao_padrao?: InstanceType<typeof Funcao> | null;
  tags?: InstanceType<typeof MembroTag>[];
};

function toMembroAttributes(row: InstanceType<typeof Membro>): MembroAttributes {
  return row.get({ plain: true }) as MembroAttributes;
}

function toPublic(row: MembroRow): MembroPublic {
  const base = toMembroAttributes(row);
  const endereco = row.endereco
    ? (row.endereco.get({ plain: true }) as EnderecoAttributes)
    : null;
  const funcao = row.funcao_padrao
    ? (row.funcao_padrao.get({ plain: true }) as FuncaoAttributes)
    : null;
  const tags = (row.tags ?? []).map((tag) => {
    const plain = tag.get({ plain: true }) as MembroTagAttributes & {
      MembroTagVinculo?: unknown;
    };
    const { MembroTagVinculo: _junction, ...attrs } = plain;
    return attrs as MembroTagAttributes;
  });

  return {
    ...base,
    endereco,
    funcao_padrao: funcao ? { id: funcao.id, nome: funcao.nome } : null,
    tags,
  };
}

const includeDetails = [
  { model: Endereco, as: 'endereco', required: false },
  { model: Funcao, as: 'funcao_padrao', required: false },
  { model: MembroTag, as: 'tags', required: false },
] as const;

function buildListWhere(filters: ListMembrosFilters): WhereOptions {
  const conditions: WhereOptions[] = [];

  if (filters.ativo !== undefined) {
    conditions.push({ ativo: filters.ativo });
  }

  if (filters.tipo !== undefined) {
    conditions.push({ tipo: filters.tipo });
  }

  if (filters.funcao_padrao_id !== undefined) {
    conditions.push({ funcao_padrao_id: filters.funcao_padrao_id });
  }

  if (filters.search) {
    const raw = filters.search.trim();
    const term = `%${raw.toLowerCase()}%`;
    const digits = raw.replace(/\D/g, '');
    const or: WhereOptions[] = [
      sequelize.where(sequelize.fn('lower', sequelize.col('Membro.nome')), { [Op.like]: term }),
    ];

    if (digits.length > 0) {
      or.push({ cpf: { [Op.like]: `%${digits}%` } });
    }

    conditions.push({ [Op.or]: or });
  }

  return conditions.length > 0 ? { [Op.and]: conditions } : {};
}

export class MembroRepository {
  async findById(id: number, transaction?: Transaction): Promise<MembroPublic | null> {
    const row = (await Membro.findByPk(id, {
      include: [...includeDetails],
      transaction,
    })) as MembroRow | null;

    return row ? toPublic(row) : null;
  }

  async findAndCountAll(
    filters: ListMembrosFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: MembroPublic[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Membro.findAndCountAll({
      where,
      include: [...includeDetails],
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return {
      rows: (rows as MembroRow[]).map(toPublic),
      count,
    };
  }

  async findByCpf(cpf: string, excludeMembroId?: number): Promise<MembroAttributes | null> {
    const row = await Membro.findOne({ where: { cpf } });
    if (!row) return null;

    const attrs = toMembroAttributes(row);
    if (excludeMembroId !== undefined && attrs.id === excludeMembroId) {
      return null;
    }

    return attrs;
  }

  async findByUserId(userId: number): Promise<MembroAttributes | null> {
    const row = await Membro.findOne({ where: { user_id: userId } });
    return row ? toMembroAttributes(row) : null;
  }

  async create(data: CreateMembroInput, transaction: Transaction): Promise<MembroPublic> {
    let endereco_id = data.endereco_id ?? null;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const row = await Membro.create(
      {
        user_id: data.user_id ?? null,
        nome: data.nome.trim(),
        cpf: data.cpf,
        telefone: data.telefone ?? null,
        tipo: data.tipo,
        funcao_padrao_id: data.funcao_padrao_id ?? null,
        observacoes: data.observacoes ?? null,
        endereco_id,
        ativo: data.ativo ?? true,
        pix_chave: data.pix_chave ?? null,
        pix_tipo: data.pix_tipo ?? null,
        banco: data.banco ?? null,
        agencia: data.agencia ?? null,
        conta: data.conta ?? null,
      },
      { transaction },
    );

    const id = (row.get({ plain: true }) as MembroAttributes).id;
    const created = await this.findById(id, transaction);
    if (!created) {
      throw new Error('Falha ao carregar membro criado');
    }
    return created;
  }

  async update(
    id: number,
    current: MembroPublic,
    data: UpdateMembroInput,
    transaction: Transaction,
  ): Promise<MembroPublic | null> {
    let endereco_id = data.endereco_id !== undefined ? data.endereco_id : current.endereco_id;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const payload: Partial<MembroAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome.trim();
    if (data.cpf !== undefined) payload.cpf = data.cpf;
    if (data.telefone !== undefined) payload.telefone = data.telefone;
    if (data.tipo !== undefined) payload.tipo = data.tipo;
    if (data.funcao_padrao_id !== undefined) payload.funcao_padrao_id = data.funcao_padrao_id;
    if (data.observacoes !== undefined) payload.observacoes = data.observacoes;
    if (data.ativo !== undefined) payload.ativo = data.ativo;
    if (data.user_id !== undefined) payload.user_id = data.user_id;
    if (data.pix_chave !== undefined) payload.pix_chave = data.pix_chave;
    if (data.pix_tipo !== undefined) payload.pix_tipo = data.pix_tipo;
    if (data.banco !== undefined) payload.banco = data.banco;
    if (data.agencia !== undefined) payload.agencia = data.agencia;
    if (data.conta !== undefined) payload.conta = data.conta;
    if (data.endereco_id !== undefined || data.endereco) {
      payload.endereco_id = endereco_id;
    }

    if (Object.keys(payload).length > 0) {
      await Membro.update(payload, { where: { id }, transaction });
    }

    return this.findById(id, transaction);
  }

  async setAtivo(id: number, ativo: boolean, transaction: Transaction): Promise<MembroPublic | null> {
    await Membro.update({ ativo }, { where: { id }, transaction });
    return this.findById(id, transaction);
  }
}

export const membroRepository = new MembroRepository();
