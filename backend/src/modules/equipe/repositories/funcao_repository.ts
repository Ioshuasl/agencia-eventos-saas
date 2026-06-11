import { Op } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { Membro } from '../../users/models/membro_model.js';
import type {
  CreateFuncaoInput,
  FuncaoAttributes,
  ListFuncoesFilters,
  UpdateFuncaoInput,
} from '../interfaces/funcao_interface.js';
import { Funcao } from '../models/funcao_model.js';

function toAttributes(row: InstanceType<typeof Funcao>): FuncaoAttributes {
  return row.get({ plain: true }) as FuncaoAttributes;
}

export class FuncaoRepository {
  async create(data: CreateFuncaoInput): Promise<FuncaoAttributes> {
    const row = await Funcao.create({
      nome: data.nome.trim(),
      descricao: data.descricao?.trim() ?? null,
    });
    return toAttributes(row);
  }

  async findById(id: number): Promise<FuncaoAttributes | null> {
    const row = await Funcao.findByPk(id);
    return row ? toAttributes(row) : null;
  }

  async findByNome(nome: string, excludeId?: number): Promise<FuncaoAttributes | null> {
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
    const row = await Funcao.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async update(id: number, data: UpdateFuncaoInput): Promise<FuncaoAttributes | null> {
    const row = await Funcao.findByPk(id);
    if (!row) return null;

    const payload: UpdateFuncaoInput = { ...data };
    if (payload.nome !== undefined) {
      payload.nome = payload.nome.trim();
    }
    if (payload.descricao !== undefined) {
      payload.descricao = payload.descricao?.trim() ?? null;
    }

    await row.update(payload);
    return toAttributes(row);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await Funcao.destroy({ where: { id } });
    return deleted > 0;
  }

  async countLinkedMembros(funcaoId: number): Promise<number> {
    return Membro.count({ where: { funcao_padrao_id: funcaoId } });
  }

  async findAndCountAll(
    filters: ListFuncoesFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: FuncaoAttributes[]; count: number }> {
    const where: Record<string, unknown> = {};

    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.or as unknown as string] = [
        sequelize.where(sequelize.fn('lower', sequelize.col('nome')), { [Op.like]: term }),
        sequelize.where(sequelize.fn('lower', sequelize.col('descricao')), { [Op.like]: term }),
      ];
    }

    const { rows, count } = await Funcao.findAndCountAll({
      where,
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return { rows: rows.map(toAttributes), count };
  }
}

export const funcaoRepository = new FuncaoRepository();
