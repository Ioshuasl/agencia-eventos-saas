import { Op } from 'sequelize';
import type {
  CreateActivityLogInput,
  ListActivityLogFilters,
  UserActivityLogAttributes,
  UserActivityLogPublic,
} from '../interfaces/user_activity_log_interface.js';
import { ACTIVITY_ENTIDADE } from '../helpers/activity_log_helper.js';
import type { UserAttributes } from '../interfaces/user_interface.js';
import { User } from '../models/user_model.js';
import { UserActivityLog } from '../models/user_activity_log_model.js';

const listInclude = [
  {
    model: User,
    as: 'user',
    attributes: ['id', 'email', 'username'],
    required: true,
  },
];

function toAttributes(row: InstanceType<typeof UserActivityLog>): UserActivityLogAttributes {
  return row.get({ plain: true }) as UserActivityLogAttributes;
}

function toPublic(row: InstanceType<typeof UserActivityLog>): UserActivityLogPublic {
  const plain = row.get({ plain: true }) as UserActivityLogAttributes & {
    user: Pick<UserAttributes, 'id' | 'email' | 'username'>;
  };

  return {
    id: plain.id,
    user_id: plain.user_id,
    acao: plain.acao,
    entidade: plain.entidade,
    entidade_id: plain.entidade_id,
    metadata: plain.metadata,
    ip: plain.ip,
    created_at: plain.created_at,
    user: plain.user,
  };
}

export class UserActivityLogRepository {
  async create(data: CreateActivityLogInput): Promise<UserActivityLogAttributes> {
    const row = await UserActivityLog.create({
      user_id: data.user_id,
      acao: data.acao,
      entidade: data.entidade,
      entidade_id: data.entidade_id ?? null,
      metadata: data.metadata ?? null,
      ip: data.ip ?? null,
    });
    return toAttributes(row);
  }

  async findById(id: number): Promise<UserActivityLogPublic | null> {
    const row = await UserActivityLog.findByPk(id, { include: listInclude });
    return row ? toPublic(row) : null;
  }

  async findAndCountAll(
    filters: ListActivityLogFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: UserActivityLogPublic[]; count: number }> {
    const where: Record<string, unknown> = {};

    if (filters.user_id !== undefined) {
      where.user_id = filters.user_id;
    }
    if (filters.entidade !== undefined) {
      where.entidade = filters.entidade;
    }
    if (filters.acao !== undefined) {
      where.acao = filters.acao;
    }

    const { rows, count } = await UserActivityLog.findAndCountAll({
      where,
      include: listInclude,
      offset,
      limit,
      order: [['created_at', 'DESC']],
    });

    return {
      rows: rows.map(toPublic),
      count,
    };
  }

  async findCadastralForCliente(
    clienteId: number,
    representanteIds: number[],
  ): Promise<UserActivityLogPublic[]> {
    const conditions: Record<string, unknown>[] = [
      { entidade: ACTIVITY_ENTIDADE.CLIENTES, entidade_id: clienteId },
    ];

    if (representanteIds.length > 0) {
      conditions.push({
        entidade: ACTIVITY_ENTIDADE.CLIENTES_REPRESENTANTES,
        entidade_id: { [Op.in]: representanteIds },
      });
    }

    const rows = await UserActivityLog.findAll({
      where: { [Op.or]: conditions },
      include: listInclude,
      order: [['created_at', 'DESC']],
    });

    return rows.map(toPublic);
  }
}

export const userActivityLogRepository = new UserActivityLogRepository();
