import { Op, type Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { normalizeEmail, normalizeUsername } from '../../../shared/utils/normalize_login.js';
import type {
  CreateUserInput,
  ListUsersFilters,
  UpdateUserInput,
  UserAttributes,
  UserPublic,
} from '../interfaces/user_interface.js';
import { User } from '../models/user_model.js';

function toAttributes(row: InstanceType<typeof User>): UserAttributes {
  return row.get({ plain: true }) as UserAttributes;
}

export function toUserPublic(attrs: UserAttributes): UserPublic {
  const { senha_hash: _senha, ...publicFields } = attrs;
  return publicFields;
}

export class UserRepository {
  async create(
    data: CreateUserInput & { senha_hash: string },
    transaction?: Transaction,
  ): Promise<UserAttributes> {
    const row = await User.create(
      {
        email: normalizeEmail(data.email),
        username: data.username ? normalizeUsername(data.username) : null,
        senha_hash: data.senha_hash,
        tipo: data.tipo,
        ativo: data.ativo ?? true,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async findById(id: number, transaction?: Transaction): Promise<UserAttributes | null> {
    const row = await User.findByPk(id, { transaction });
    return row ? toAttributes(row) : null;
  }

  async findByEmail(email: string, excludeId?: number): Promise<UserAttributes | null> {
    const where: Record<string, unknown> = {
      [Op.and]: sequelize.where(
        sequelize.fn('lower', sequelize.col('email')),
        normalizeEmail(email),
      ),
    };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await User.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async findByUsername(username: string, excludeId?: number): Promise<UserAttributes | null> {
    const normalized = normalizeUsername(username);
    const where: Record<string, unknown> = {
      username: { [Op.ne]: null },
      [Op.and]: sequelize.where(
        sequelize.fn('lower', sequelize.col('username')),
        normalized,
      ),
    };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await User.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async update(
    id: number,
    data: UpdateUserInput & { senha_hash?: string },
    transaction?: Transaction,
  ): Promise<UserAttributes | null> {
    const row = await User.findByPk(id, { transaction });
    if (!row) return null;

    const payload: UpdateUserInput & { senha_hash?: string } = { ...data };
    if (payload.email !== undefined) {
      payload.email = normalizeEmail(payload.email);
    }
    if (payload.username !== undefined && payload.username !== null) {
      payload.username = normalizeUsername(payload.username);
    }

    await row.update(payload, { transaction });
    return toAttributes(row);
  }

  async findAndCountAll(
    filters: ListUsersFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: UserAttributes[]; count: number }> {
    const where: Record<string, unknown> = {};

    if (filters.tipo !== undefined) {
      where.tipo = filters.tipo;
    }
    if (filters.ativo !== undefined) {
      where.ativo = filters.ativo;
    }
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.or as unknown as string] = [
        sequelize.where(sequelize.fn('lower', sequelize.col('email')), { [Op.like]: term }),
        sequelize.where(sequelize.fn('lower', sequelize.col('username')), { [Op.like]: term }),
      ];
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      offset,
      limit,
      order: [['id', 'ASC']],
    });

    return {
      rows: rows.map(toAttributes),
      count,
    };
  }
}

export const userRepository = new UserRepository();
