import type { Transaction } from 'sequelize';
import type {
  CreateMembroFotoInput,
  ListMembroFotosFilters,
  MembroFotoAttributes,
} from '../interfaces/membro_foto_interface.js';
import { MembroFoto } from '../models/membro_foto_model.js';

function toAttributes(row: InstanceType<typeof MembroFoto>): MembroFotoAttributes {
  return row.get({ plain: true }) as MembroFotoAttributes;
}

export class MembroFotoRepository {
  async create(
    data: CreateMembroFotoInput,
    transaction?: Transaction,
  ): Promise<MembroFotoAttributes> {
    const row = await MembroFoto.create(
      {
        membro_id: data.membro_id,
        tipo: data.tipo,
        foto_url: data.foto_url,
        ordem: data.ordem ?? null,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async findById(id: number): Promise<MembroFotoAttributes | null> {
    const row = await MembroFoto.findByPk(id);
    return row ? toAttributes(row) : null;
  }

  async findByMembroId(
    membroId: number,
    filters: ListMembroFotosFilters = {},
  ): Promise<MembroFotoAttributes[]> {
    const where: Record<string, unknown> = { membro_id: membroId };
    if (filters.tipo !== undefined) {
      where.tipo = filters.tipo;
    }

    const rows = await MembroFoto.findAll({
      where,
      order: [
        ['tipo', 'ASC'],
        ['ordem', 'ASC NULLS LAST'],
        ['id', 'ASC'],
      ],
    });

    return rows.map(toAttributes);
  }

  async countByMembroAndTipo(membroId: number, tipo: string): Promise<number> {
    return MembroFoto.count({ where: { membro_id: membroId, tipo } });
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await MembroFoto.destroy({ where: { id }, transaction });
    return deleted > 0;
  }
}

export const membroFotoRepository = new MembroFotoRepository();
