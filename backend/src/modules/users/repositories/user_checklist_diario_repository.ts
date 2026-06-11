import type {
  CreateChecklistDiarioInput,
  ListChecklistDiarioFilters,
  UpdateChecklistDiarioInput,
  UserChecklistDiarioAttributes,
} from '../interfaces/user_checklist_diario_interface.js';
import { UserChecklistDiario } from '../models/user_checklist_diario_model.js';

function toAttributes(
  row: InstanceType<typeof UserChecklistDiario>,
): UserChecklistDiarioAttributes {
  return row.get({ plain: true }) as UserChecklistDiarioAttributes;
}

export class UserChecklistDiarioRepository {
  async create(
    userId: number,
    data: CreateChecklistDiarioInput,
  ): Promise<UserChecklistDiarioAttributes> {
    const concluido = data.concluido ?? false;
    const row = await UserChecklistDiario.create({
      user_id: userId,
      data: data.data,
      descricao: data.descricao.trim(),
      concluido,
      concluido_em: concluido ? new Date() : null,
    });
    return toAttributes(row);
  }

  async findById(id: number): Promise<UserChecklistDiarioAttributes | null> {
    const row = await UserChecklistDiario.findByPk(id);
    return row ? toAttributes(row) : null;
  }

  async update(
    id: number,
    data: UpdateChecklistDiarioInput,
  ): Promise<UserChecklistDiarioAttributes | null> {
    const row = await UserChecklistDiario.findByPk(id);
    if (!row) return null;

    const payload: UpdateChecklistDiarioInput & { concluido_em?: Date | null } = { ...data };
    if (payload.descricao !== undefined) {
      payload.descricao = payload.descricao.trim();
    }
    if (payload.concluido !== undefined) {
      payload.concluido_em = payload.concluido ? new Date() : null;
    }

    await row.update(payload);
    return toAttributes(row);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await UserChecklistDiario.destroy({ where: { id } });
    return deleted > 0;
  }

  async findAndCountAll(
    filters: ListChecklistDiarioFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: UserChecklistDiarioAttributes[]; count: number }> {
    const where: Record<string, unknown> = {
      user_id: filters.user_id,
    };

    if (filters.data !== undefined) {
      where.data = filters.data;
    }
    if (filters.concluido !== undefined) {
      where.concluido = filters.concluido;
    }

    const { rows, count } = await UserChecklistDiario.findAndCountAll({
      where,
      offset,
      limit,
      order: [
        ['data', 'DESC'],
        ['concluido', 'ASC'],
        ['id', 'ASC'],
      ],
    });

    return {
      rows: rows.map(toAttributes),
      count,
    };
  }
}

export const userChecklistDiarioRepository = new UserChecklistDiarioRepository();
