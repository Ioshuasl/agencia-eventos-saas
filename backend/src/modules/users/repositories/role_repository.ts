import { Op, type Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type { PermissionAttributes } from '../interfaces/permission_interface.js';
import type {
  CreateRoleInput,
  ListRolesFilters,
  RoleAttributes,
  RolePublic,
  UpdateRoleInput,
  UserRolesResponse,
} from '../interfaces/role_interface.js';
import { Permission } from '../models/permission_model.js';
import { Role } from '../models/role_model.js';
import { RolePermission } from '../models/role_permission_model.js';
import { User } from '../models/user_model.js';
import { UserRole } from '../models/user_role_model.js';

const rolePermissionsInclude = {
  model: Permission,
  as: 'permissions',
  attributes: ['id', 'nome', 'created_at', 'updated_at'],
  through: { attributes: [] },
};

function toAttributes(row: InstanceType<typeof Role>): RoleAttributes {
  return row.get({ plain: true }) as RoleAttributes;
}

function toPublic(row: InstanceType<typeof Role>): RolePublic {
  const plain = row.get({ plain: true }) as RoleAttributes & {
    permissions?: PermissionAttributes[];
  };
  return {
    id: plain.id,
    nome: plain.nome,
    created_at: plain.created_at,
    updated_at: plain.updated_at,
    permissions: plain.permissions ?? [],
  };
}

export class RoleRepository {
  async create(data: CreateRoleInput, transaction?: Transaction): Promise<RolePublic> {
    const row = await Role.create({ nome: data.nome.trim() }, { transaction });
    const loaded = await Role.findByPk(row.get('id') as number, {
      include: [rolePermissionsInclude],
      transaction,
    });
    if (!loaded) {
      throw new Error('Falha ao carregar role recém-criada');
    }
    return toPublic(loaded);
  }

  async findById(id: number): Promise<RolePublic | null> {
    const row = await Role.findByPk(id, { include: [rolePermissionsInclude] });
    return row ? toPublic(row) : null;
  }

  async findByIds(ids: number[]): Promise<RoleAttributes[]> {
    if (ids.length === 0) return [];
    const rows = await Role.findAll({ where: { id: { [Op.in]: ids } } });
    return rows.map(toAttributes);
  }

  async findByNome(nome: string, excludeId?: number): Promise<RoleAttributes | null> {
    const normalized = nome.trim();
    const where: Record<string, unknown> = {
      [Op.and]: sequelize.where(
        sequelize.fn('lower', sequelize.col('nome')),
        normalized.toLowerCase(),
      ),
    };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await Role.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async update(
    id: number,
    data: UpdateRoleInput,
    transaction?: Transaction,
  ): Promise<RolePublic | null> {
    const row = await Role.findByPk(id, { transaction });
    if (!row) return null;
    const payload = { ...data };
    if (payload.nome !== undefined) {
      payload.nome = payload.nome.trim();
    }
    await row.update(payload, { transaction });

    const loaded = await Role.findByPk(id, {
      include: [rolePermissionsInclude],
      transaction,
    });
    return loaded ? toPublic(loaded) : null;
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    await RolePermission.destroy({ where: { role_id: id }, transaction });
    const deleted = await Role.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async countLinkedUsers(roleId: number): Promise<number> {
    return UserRole.count({ where: { role_id: roleId } });
  }

  async setPermissions(
    roleId: number,
    permissionIds: number[],
    transaction?: Transaction,
  ): Promise<RolePublic | null> {
    await RolePermission.destroy({ where: { role_id: roleId }, transaction });
    if (permissionIds.length > 0) {
      await RolePermission.bulkCreate(
        permissionIds.map((permission_id) => ({ role_id: roleId, permission_id })),
        { transaction },
      );
    }

    return this.findByIdWithTransaction(roleId, transaction);
  }

  async setUserRoles(
    userId: number,
    roleIds: number[],
    transaction?: Transaction,
  ): Promise<UserRolesResponse> {
    await UserRole.destroy({ where: { user_id: userId }, transaction });
    if (roleIds.length > 0) {
      await UserRole.bulkCreate(
        roleIds.map((role_id) => ({ user_id: userId, role_id })),
        { transaction },
      );
    }

    const roles = await this.findRolesByUserId(userId, transaction);
    return { user_id: userId, roles };
  }

  async findRolesByUserId(userId: number, transaction?: Transaction): Promise<RolePublic[]> {
    const rows = await Role.findAll({
      include: [
        rolePermissionsInclude,
        {
          model: User,
          as: 'users',
          attributes: [],
          where: { id: userId },
          required: true,
          through: { attributes: [] },
        },
      ],
      order: [['nome', 'ASC']],
      transaction,
    });

    return rows.map(toPublic);
  }

  async findAndCountAll(
    filters: ListRolesFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: RolePublic[]; count: number }> {
    const where: Record<string, unknown> = {};
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.and as unknown as string] = sequelize.where(
        sequelize.fn('lower', sequelize.col('nome')),
        { [Op.like]: term },
      );
    }

    const { rows, count } = await Role.findAndCountAll({
      where,
      include: [rolePermissionsInclude],
      offset,
      limit,
      order: [['nome', 'ASC']],
      distinct: true,
    });

    return { rows: rows.map(toPublic), count };
  }

  private async findByIdWithTransaction(
    id: number,
    transaction?: Transaction,
  ): Promise<RolePublic | null> {
    const row = await Role.findByPk(id, {
      include: [rolePermissionsInclude],
      transaction,
    });
    return row ? toPublic(row) : null;
  }
}

export const roleRepository = new RoleRepository();
