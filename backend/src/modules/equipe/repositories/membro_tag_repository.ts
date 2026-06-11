import { Op, type Transaction, type WhereOptions } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { MembroTagVinculo } from '../models/membro_tag_vinculo_model.js';
import { MembroTag } from '../models/membro_tag_model.js';
import type {
  CreateMembroTagInput,
  ListMembroTagsFilters,
  MembroTagAttributes,
} from '../interfaces/membro_tag_interface.js';

function toAttributes(row: InstanceType<typeof MembroTag>): MembroTagAttributes {
  return row.get({ plain: true }) as MembroTagAttributes;
}

export class MembroTagRepository {
  async create(data: CreateMembroTagInput, transaction?: Transaction): Promise<MembroTagAttributes> {
    const row = await MembroTag.create({ nome: data.nome.trim() }, { transaction });
    return toAttributes(row);
  }

  async findById(id: number, transaction?: Transaction): Promise<MembroTagAttributes | null> {
    const row = await MembroTag.findByPk(id, { transaction });
    return row ? toAttributes(row) : null;
  }

  async findByNome(nome: string, excludeId?: number): Promise<MembroTagAttributes | null> {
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
    const row = await MembroTag.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async findAllByIds(ids: number[], transaction?: Transaction): Promise<MembroTagAttributes[]> {
    if (ids.length === 0) return [];
    const rows = await MembroTag.findAll({
      where: { id: { [Op.in]: ids } },
      transaction,
    });
    return rows.map(toAttributes);
  }

  async findAndCountAll(
    filters: ListMembroTagsFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: MembroTagAttributes[]; count: number }> {
    const where: WhereOptions = {};
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.and as unknown as string] = sequelize.where(
        sequelize.fn('lower', sequelize.col('nome')),
        { [Op.like]: term },
      );
    }

    const { rows, count } = await MembroTag.findAndCountAll({
      where,
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return { rows: rows.map(toAttributes), count };
  }

  async setMembroTags(
    membroId: number,
    tagIds: number[],
    transaction: Transaction,
  ): Promise<void> {
    await MembroTagVinculo.destroy({ where: { membro_id: membroId }, transaction });

    if (tagIds.length === 0) return;

    await MembroTagVinculo.bulkCreate(
      tagIds.map((tag_id) => ({ membro_id: membroId, tag_id })),
      { transaction },
    );
  }
}

export const membroTagRepository = new MembroTagRepository();
