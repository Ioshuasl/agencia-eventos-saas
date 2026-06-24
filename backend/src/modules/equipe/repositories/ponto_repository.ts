import { type Transaction, type WhereOptions } from 'sequelize';
import { EventoMembro } from '../../eventos/models/evento_membro_model.js';
import type {
  CreatePontoInput,
  ListPontosFilters,
  PontoAttributes,
} from '../interfaces/ponto_interface.js';
import { Diaria } from '../models/diaria_model.js';
import { Ponto } from '../models/ponto_model.js';

function toAttributes(row: InstanceType<typeof Ponto>): PontoAttributes {
  return row.get({ plain: true }) as PontoAttributes;
}

export class PontoRepository {
  async create(data: CreatePontoInput, transaction?: Transaction): Promise<PontoAttributes> {
    const row = await Ponto.create(
      {
        diaria_id: data.diaria_id,
        tipo: data.tipo,
        data_hora: data.data_hora,
        foto_url: data.foto_url,
        status_validacao: data.status_validacao ?? 'pendente',
        form_version_id: data.form_version_id ?? null,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async findById(id: number, transaction?: Transaction): Promise<PontoAttributes | null> {
    const row = await Ponto.findByPk(id, { transaction });
    return row ? toAttributes(row) : null;
  }

  async findByDiariaId(diariaId: number, transaction?: Transaction): Promise<PontoAttributes[]> {
    const rows = await Ponto.findAll({
      where: { diaria_id: diariaId },
      order: [
        ['data_hora', 'ASC'],
        ['id', 'ASC'],
      ],
      transaction,
    });
    return rows.map(toAttributes);
  }

  async findByMembroId(membroId: number, transaction?: Transaction): Promise<PontoAttributes[]> {
    const rows = await Ponto.findAll({
      include: [
        {
          model: Diaria,
          as: 'diaria',
          attributes: [],
          required: true,
          include: [
            {
              model: EventoMembro,
              as: 'evento_membro',
              attributes: [],
              where: { membro_id: membroId },
              required: true,
            },
          ],
        },
      ],
      order: [
        ['data_hora', 'DESC'],
        ['id', 'DESC'],
      ],
      transaction,
    });
    return rows.map(toAttributes);
  }

  async findAndCountAll(
    filters: ListPontosFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: PontoAttributes[]; count: number }> {
    const where: WhereOptions<PontoAttributes> = {};

    if (filters.diaria_id !== undefined) {
      where.diaria_id = filters.diaria_id;
    }

    const { rows, count } = await Ponto.findAndCountAll({
      where,
      offset,
      limit,
      order: [
        ['data_hora', 'DESC'],
        ['id', 'DESC'],
      ],
    });

    return { rows: rows.map(toAttributes), count };
  }
}

export const pontoRepository = new PontoRepository();
