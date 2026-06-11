import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { Endereco } from '../../enderecos/models/endereco_model.js';
import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import { CLIENTE_TIPO } from '../enum/index.js';
import type {
  ClienteAttributes,
  ClientePfAttributes,
  ClientePjAttributes,
  ClientePfPublic,
  ClientePjPublic,
  ClientePublic,
  CreateClienteInput,
  ListClientesFilters,
  UpdateClienteInput,
} from '../interfaces/cliente_interface.js';
import { Cliente } from '../models/cliente_model.js';
import { ClientePf } from '../models/cliente_pf_model.js';
import { ClientePj } from '../models/cliente_pj_model.js';

type ClienteRow = InstanceType<typeof Cliente> & {
  pf?: InstanceType<typeof ClientePf> | null;
  pj?: InstanceType<typeof ClientePj> | null;
  endereco?: InstanceType<typeof Endereco> | null;
};

function toClienteAttributes(row: InstanceType<typeof Cliente>): ClienteAttributes {
  return row.get({ plain: true }) as ClienteAttributes;
}

function toPublic(row: ClienteRow): ClientePublic {
  const base = toClienteAttributes(row);
  const endereco = row.endereco
    ? (row.endereco.get({ plain: true }) as EnderecoAttributes)
    : null;

  if (base.tipo === CLIENTE_TIPO.PF) {
    if (!row.pf) {
      throw new Error('Cliente PF sem especialização');
    }
    const result: ClientePfPublic = {
      id: base.id,
      tipo: CLIENTE_TIPO.PF,
      user_id: base.user_id,
      telefone: base.telefone,
      email: base.email,
      classificacao: base.classificacao,
      endereco_id: base.endereco_id,
      ativo: base.ativo,
      created_at: base.created_at,
      updated_at: base.updated_at,
      pf: row.pf.get({ plain: true }) as ClientePfAttributes,
      endereco,
    };
    return result;
  }

  if (!row.pj) {
    throw new Error('Cliente PJ sem especialização');
  }

  const result: ClientePjPublic = {
    id: base.id,
    tipo: CLIENTE_TIPO.PJ,
    user_id: base.user_id,
    telefone: base.telefone,
    email: base.email,
    classificacao: base.classificacao,
    endereco_id: base.endereco_id,
    ativo: base.ativo,
    created_at: base.created_at,
    updated_at: base.updated_at,
    pj: row.pj.get({ plain: true }) as ClientePjAttributes,
    endereco,
  };
  return result;
}

const includeDetails = [
  { model: ClientePf, as: 'pf', required: false },
  { model: ClientePj, as: 'pj', required: false },
  { model: Endereco, as: 'endereco', required: false },
] as const;

function buildListWhere(filters: ListClientesFilters): WhereOptions {
  const where: WhereOptions = {};

  if (filters.tipo !== undefined) {
    where.tipo = filters.tipo;
  }
  if (filters.classificacao !== undefined) {
    where.classificacao = filters.classificacao;
  }
  if (filters.ativo !== undefined) {
    where.ativo = filters.ativo;
  }

  if (filters.search) {
    const raw = filters.search.trim();
    const term = `%${raw.toLowerCase()}%`;
    const digits = raw.replace(/\D/g, '');
    const or: WhereOptions[] = [
      sequelize.where(sequelize.fn('lower', sequelize.col('Cliente.email')), { [Op.like]: term }),
      sequelize.where(sequelize.fn('lower', sequelize.col('pf.nome')), { [Op.like]: term }),
      sequelize.where(sequelize.fn('lower', sequelize.col('pj.razao_social')), { [Op.like]: term }),
      sequelize.where(sequelize.fn('lower', sequelize.col('pj.nome_fantasia')), { [Op.like]: term }),
    ];

    if (digits.length > 0) {
      or.push({ '$pf.cpf$': { [Op.like]: `%${digits}%` } });
      or.push({ '$pj.cnpj$': { [Op.like]: `%${digits}%` } });
    }

    (where as Record<string, unknown>)[Op.or as unknown as string] = or;
  }

  return where;
}

export class ClienteRepository {
  async findById(id: number, transaction?: Transaction): Promise<ClientePublic | null> {
    const row = (await Cliente.findByPk(id, {
      include: [...includeDetails],
      transaction,
    })) as ClienteRow | null;
    return row ? toPublic(row) : null;
  }

  async findAndCountAll(
    filters: ListClientesFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: ClientePublic[]; count: number }> {
    const where = buildListWhere(filters);

    const { rows, count } = await Cliente.findAndCountAll({
      where,
      include: [...includeDetails],
      offset,
      limit,
      order: [['id', 'ASC']],
      distinct: true,
      subQuery: false,
    });

    return {
      rows: (rows as ClienteRow[]).map(toPublic),
      count,
    };
  }

  async findByUserId(userId: number): Promise<ClienteAttributes | null> {
    const row = await Cliente.findOne({ where: { user_id: userId } });
    return row ? toClienteAttributes(row) : null;
  }

  async findByCpf(cpf: string, excludeClienteId?: number): Promise<ClientePfAttributes | null> {
    const row = await ClientePf.findOne({ where: { cpf } });
    if (!row) return null;
    const attrs = row.get({ plain: true }) as ClientePfAttributes;
    if (excludeClienteId !== undefined && attrs.cliente_id === excludeClienteId) {
      return null;
    }
    return attrs;
  }

  async findByCnpj(cnpj: string, excludeClienteId?: number): Promise<ClientePjAttributes | null> {
    const row = await ClientePj.findOne({ where: { cnpj } });
    if (!row) return null;
    const attrs = row.get({ plain: true }) as ClientePjAttributes;
    if (excludeClienteId !== undefined && attrs.cliente_id === excludeClienteId) {
      return null;
    }
    return attrs;
  }

  async create(data: CreateClienteInput, transaction: Transaction): Promise<ClientePublic> {
    let endereco_id = data.endereco_id ?? null;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const cliente = await Cliente.create(
      {
        tipo: data.tipo,
        user_id: data.user_id ?? null,
        telefone: data.telefone ?? null,
        email: data.email ?? null,
        classificacao: data.classificacao ?? null,
        endereco_id,
        ativo: data.ativo ?? true,
      },
      { transaction },
    );

    const clienteId = (cliente.get({ plain: true }) as ClienteAttributes).id;

    if (data.tipo === CLIENTE_TIPO.PF) {
      await ClientePf.create(
        {
          cliente_id: clienteId,
          nome: data.nome,
          cpf: data.cpf,
        },
        { transaction },
      );
    } else {
      await ClientePj.create(
        {
          cliente_id: clienteId,
          razao_social: data.razao_social,
          nome_fantasia: data.nome_fantasia ?? null,
          cnpj: data.cnpj,
        },
        { transaction },
      );
    }

    const created = await this.findById(clienteId, transaction);
    if (!created) {
      throw new Error('Falha ao carregar cliente criado');
    }
    return created;
  }

  async update(
    id: number,
    current: ClientePublic,
    data: UpdateClienteInput,
    transaction: Transaction,
  ): Promise<ClientePublic | null> {
    let endereco_id = data.endereco_id !== undefined ? data.endereco_id : current.endereco_id;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const clientePayload: Partial<ClienteAttributes> = {};
    if (data.telefone !== undefined) clientePayload.telefone = data.telefone;
    if (data.email !== undefined) clientePayload.email = data.email;
    if (data.classificacao !== undefined) clientePayload.classificacao = data.classificacao;
    if (data.ativo !== undefined) clientePayload.ativo = data.ativo;
    if (data.user_id !== undefined) clientePayload.user_id = data.user_id;
    if (data.endereco_id !== undefined || data.endereco) {
      clientePayload.endereco_id = endereco_id;
    }

    const row = await Cliente.findByPk(id, { transaction });
    if (!row) return null;

    if (Object.keys(clientePayload).length > 0) {
      await row.update(clientePayload, { transaction });
    }

    if (current.tipo === CLIENTE_TIPO.PF) {
      const pfPayload: Partial<ClientePfAttributes> = {};
      if ('nome' in data && data.nome !== undefined) pfPayload.nome = data.nome;
      if ('cpf' in data && data.cpf !== undefined) pfPayload.cpf = data.cpf;

      if (Object.keys(pfPayload).length > 0) {
        await ClientePf.update(pfPayload, { where: { cliente_id: id }, transaction });
      }
    } else {
      const pjPayload: Partial<ClientePjAttributes> = {};
      if ('razao_social' in data && data.razao_social !== undefined) {
        pjPayload.razao_social = data.razao_social;
      }
      if ('nome_fantasia' in data && data.nome_fantasia !== undefined) {
        pjPayload.nome_fantasia = data.nome_fantasia;
      }
      if ('cnpj' in data && data.cnpj !== undefined) pjPayload.cnpj = data.cnpj;

      if (Object.keys(pjPayload).length > 0) {
        await ClientePj.update(pjPayload, { where: { cliente_id: id }, transaction });
      }
    }

    return this.findById(id, transaction);
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const row = await Cliente.findByPk(id, { transaction });
    if (!row) return false;

    const tipo = row.get('tipo') as ClienteAttributes['tipo'];
    if (tipo === CLIENTE_TIPO.PF) {
      await ClientePf.destroy({ where: { cliente_id: id }, transaction });
    } else {
      await ClientePj.destroy({ where: { cliente_id: id }, transaction });
    }

    const deleted = await Cliente.destroy({ where: { id }, transaction });
    return deleted > 0;
  }
}

export const clienteRepository = new ClienteRepository();
