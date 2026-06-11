import { Op, type Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { onlyDigits } from '../../../shared/utils/normalize_login.js';
import type {
  CreateUsuarioAdminInput,
  ListUsuariosAdminFilters,
  UpdateUsuarioAdminInput,
  UsuarioAdminAttributes,
  UsuarioAdminPublic,
} from '../interfaces/usuario_admin_interface.js';
import type { UserAttributes } from '../interfaces/user_interface.js';
import { Cargo } from '../models/cargo_model.js';
import { User } from '../models/user_model.js';
import { UsuarioAdmin } from '../models/usuario_admin_model.js';
import { toUserPublic } from './user_repository.js';

const listInclude = [
  {
    model: User,
    as: 'user',
    attributes: ['id', 'email', 'username', 'tipo', 'ativo', 'created_at', 'updated_at'],
    required: true,
  },
  {
    model: Cargo,
    as: 'cargo',
    attributes: ['id', 'nome'],
    required: false,
  },
] ;

function toAttributes(row: InstanceType<typeof UsuarioAdmin>): UsuarioAdminAttributes {
  return row.get({ plain: true }) as UsuarioAdminAttributes;
}

function toPublic(row: InstanceType<typeof UsuarioAdmin>): UsuarioAdminPublic {
  const plain = row.get({ plain: true }) as UsuarioAdminAttributes & {
    user: UserAttributes;
    cargo: { id: number; nome: string } | null;
  };

  return {
    id: plain.id,
    user_id: plain.user_id,
    nome: plain.nome,
    cpf: plain.cpf,
    telefone: plain.telefone,
    cargo_id: plain.cargo_id,
    endereco_id: plain.endereco_id,
    created_at: plain.created_at,
    updated_at: plain.updated_at,
    user: toUserPublic(plain.user),
    cargo: plain.cargo ?? null,
  };
}

export class UsuarioAdminRepository {
  async create(
    data: CreateUsuarioAdminInput & { user_id: number },
    transaction?: Transaction,
  ): Promise<UsuarioAdminPublic> {
    const row = await UsuarioAdmin.create(
      {
        user_id: data.user_id,
        nome: data.nome.trim(),
        cpf: onlyDigits(data.cpf),
        telefone: data.telefone ?? null,
        cargo_id: data.cargo_id ?? null,
        endereco_id: data.endereco_id ?? null,
      },
      { transaction },
    );

    const loaded = await UsuarioAdmin.findByPk(row.get('id') as number, {
      include: [...listInclude],
      transaction,
    });
    if (!loaded) {
      throw new Error('Falha ao carregar usuário admin recém-criado');
    }
    return toPublic(loaded);
  }

  async findById(id: number): Promise<UsuarioAdminPublic | null> {
    const row = await UsuarioAdmin.findByPk(id, { include: [...listInclude] });
    return row ? toPublic(row) : null;
  }

  async findByUserId(userId: number): Promise<UsuarioAdminAttributes | null> {
    const row = await UsuarioAdmin.findOne({ where: { user_id: userId } });
    return row ? toAttributes(row) : null;
  }

  async findByCpf(cpf: string, excludeId?: number): Promise<UsuarioAdminAttributes | null> {
    const digits = onlyDigits(cpf);
    const where: Record<string, unknown> = { cpf: digits };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await UsuarioAdmin.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async update(
    id: number,
    data: UpdateUsuarioAdminInput,
    transaction?: Transaction,
  ): Promise<UsuarioAdminPublic | null> {
    const row = await UsuarioAdmin.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Record<string, unknown> = { ...data };
    if (payload.nome !== undefined) {
      payload.nome = (payload.nome as string).trim();
    }
    if (payload.cpf !== undefined) {
      payload.cpf = onlyDigits(payload.cpf as string);
    }
    delete payload.email;
    delete payload.username;
    delete payload.senha;
    delete payload.ativo;

    await row.update(payload, { transaction });

    const loaded = await UsuarioAdmin.findByPk(id, { include: [...listInclude], transaction });
    return loaded ? toPublic(loaded) : null;
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await UsuarioAdmin.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async findAndCountAll(
    filters: ListUsuariosAdminFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: UsuarioAdminPublic[]; count: number }> {
    const where: Record<string, unknown> = {};
    const userWhere: Record<string, unknown> = {};

    if (filters.cargo_id !== undefined) {
      where.cargo_id = filters.cargo_id;
    }
    if (filters.ativo !== undefined) {
      userWhere.ativo = filters.ativo;
    }
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.or as unknown as string] = [
        sequelize.where(sequelize.fn('lower', sequelize.col('UsuarioAdmin.nome')), {
          [Op.like]: term,
        }),
        { cpf: { [Op.like]: `%${onlyDigits(filters.search)}%` } },
      ];
    }

    const { rows, count } = await UsuarioAdmin.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'username', 'tipo', 'ativo', 'created_at', 'updated_at'],
          required: true,
          where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
        },
        {
          model: Cargo,
          as: 'cargo',
          attributes: ['id', 'nome'],
          required: false,
        },
      ],
      offset,
      limit,
      order: [['nome', 'ASC']],
      distinct: true,
    });

    return {
      rows: rows.map(toPublic),
      count,
    };
  }
}

export const usuarioAdminRepository = new UsuarioAdminRepository();
