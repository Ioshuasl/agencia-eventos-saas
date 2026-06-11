import { Op, type Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type {
  CreatePermissionInput,
  ListPermissionsFilters,
  PermissionAttributes,
  UpdatePermissionInput,
} from '../interfaces/permission_interface.js';
import { Permission } from '../models/permission_model.js';
import { RolePermission } from '../models/role_permission_model.js';

function toAttributes(row: InstanceType<typeof Permission>): PermissionAttributes {
  return row.get({ plain: true }) as PermissionAttributes;
}

export class PermissionRepository {
  async create(data: CreatePermissionInput, transaction?: Transaction): Promise<PermissionAttributes> {
    const row = await Permission.create({ nome: data.nome.trim() }, { transaction });
    return toAttributes(row);
  }

  async findById(id: number): Promise<PermissionAttributes | null> {
    const row = await Permission.findByPk(id);
    return row ? toAttributes(row) : null;
  }

  async findByIds(ids: number[]): Promise<PermissionAttributes[]> {
    if (ids.length === 0) return [];
    const rows = await Permission.findAll({ where: { id: { [Op.in]: ids } } });
    return rows.map(toAttributes);
  }

  async findByNome(nome: string, excludeId?: number): Promise<PermissionAttributes | null> {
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
    const row = await Permission.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async update(
    id: number,
    data: UpdatePermissionInput,
    transaction?: Transaction,
  ): Promise<PermissionAttributes | null> {
    const row = await Permission.findByPk(id, { transaction });
    if (!row) return null;
    const payload = { ...data };
    if (payload.nome !== undefined) {
      payload.nome = payload.nome.trim();
    }
    await row.update(payload, { transaction });
    return toAttributes(row);
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await Permission.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async countLinkedRoles(permissionId: number): Promise<number> {
    return RolePermission.count({ where: { permission_id: permissionId } });
  }

  async findAndCountAll(
    filters: ListPermissionsFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: PermissionAttributes[]; count: number }> {
    const where: Record<string, unknown> = {};
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.and as unknown as string] = sequelize.where(
        sequelize.fn('lower', sequelize.col('nome')),
        { [Op.like]: term },
      );
    }

    const { rows, count } = await Permission.findAndCountAll({
      where,
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return { rows: rows.map(toAttributes), count };
  }
}

export const permissionRepository = new PermissionRepository();
