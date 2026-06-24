import { Op, type Transaction, type WhereOptions } from 'sequelize';
import { EventoMembro } from '../../eventos/models/evento_membro_model.js';
import type {
  AgendaMembroFilters,
  CreateDiariaInput,
  DiariaAttributes,
  ListDiariasFilters,
  UpdateDiariaInput,
} from '../interfaces/diaria_interface.js';
import { Diaria } from '../models/diaria_model.js';

function toAttributes(row: InstanceType<typeof Diaria>): DiariaAttributes {
  const plain = row.get({ plain: true }) as DiariaAttributes;
  return {
    ...plain,
    valor: Number(plain.valor),
  };
}

export class DiariaRepository {
  async create(data: CreateDiariaInput, transaction?: Transaction): Promise<DiariaAttributes> {
    const row = await Diaria.create(
      {
        evento_membro_id: data.evento_membro_id,
        data: data.data,
        hora_inicio: data.hora_inicio,
        hora_fim: data.hora_fim,
        hora_intervalo_inicio: data.hora_intervalo_inicio ?? null,
        hora_intervalo_fim: data.hora_intervalo_fim ?? null,
        valor: data.valor,
        tipo_pagamento: data.tipo_pagamento,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async findById(id: number, transaction?: Transaction): Promise<DiariaAttributes | null> {
    const row = await Diaria.findByPk(id, { transaction });
    return row ? toAttributes(row) : null;
  }

  async update(
    id: number,
    data: UpdateDiariaInput,
    transaction?: Transaction,
  ): Promise<DiariaAttributes | null> {
    const row = await Diaria.findByPk(id, { transaction });
    if (!row) return null;

    const payload: UpdateDiariaInput = { ...data };
    if (payload.hora_intervalo_inicio === undefined) {
      delete payload.hora_intervalo_inicio;
    }
    if (payload.hora_intervalo_fim === undefined) {
      delete payload.hora_intervalo_fim;
    }

    await row.update(payload, { transaction });
    return toAttributes(row);
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await Diaria.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async findAndCountAll(
    filters: ListDiariasFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: DiariaAttributes[]; count: number }> {
    const where: WhereOptions<DiariaAttributes> = {};

    if (filters.evento_membro_id !== undefined) {
      where.evento_membro_id = filters.evento_membro_id;
    }
    if (filters.data !== undefined) {
      where.data = filters.data;
    }

    const include =
      filters.membro_id !== undefined
        ? [
            {
              model: EventoMembro,
              as: 'evento_membro',
              attributes: [],
              where: { membro_id: filters.membro_id },
              required: true,
            },
          ]
        : undefined;

    const { rows, count } = await Diaria.findAndCountAll({
      where,
      include,
      offset,
      limit,
      order: [
        ['data', 'ASC'],
        ['hora_inicio', 'ASC'],
      ],
      distinct: true,
    });

    return { rows: rows.map(toAttributes), count };
  }

  async findByEventoId(eventoId: number): Promise<DiariaAttributes[]> {
    const rows = await Diaria.findAll({
      include: [
        {
          model: EventoMembro,
          as: 'evento_membro',
          attributes: [],
          where: { evento_id: eventoId },
          required: true,
        },
      ],
      order: [
        ['data', 'ASC'],
        ['hora_inicio', 'ASC'],
      ],
    });

    return rows.map(toAttributes);
  }

  async findByMembroId(
    membroId: number,
    filters: AgendaMembroFilters,
  ): Promise<DiariaAttributes[]> {
    const where: WhereOptions<DiariaAttributes> = {};

    if (filters.data_inicio !== undefined || filters.data_fim !== undefined) {
      where.data = {};
      if (filters.data_inicio !== undefined) {
        (where.data as Record<string, unknown>)[Op.gte as unknown as string] = filters.data_inicio;
      }
      if (filters.data_fim !== undefined) {
        (where.data as Record<string, unknown>)[Op.lte as unknown as string] = filters.data_fim;
      }
    }

    const rows = await Diaria.findAll({
      where,
      include: [
        {
          model: EventoMembro,
          as: 'evento_membro',
          attributes: [],
          where: { membro_id: membroId },
          required: true,
        },
      ],
      order: [
        ['data', 'ASC'],
        ['hora_inicio', 'ASC'],
      ],
    });

    return rows.map(toAttributes);
  }
}

export const diariaRepository = new DiariaRepository();
