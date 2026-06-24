import { Op, type Transaction } from 'sequelize';
import type {
  CreateEventoMembroInput,
  EventoMembroAttributes,
  UpdateEventoMembroInput,
} from '../interfaces/evento_membro_interface.js';
import { EventoMembro } from '../models/evento_membro_model.js';

function toAttributes(row: InstanceType<typeof EventoMembro>): EventoMembroAttributes {
  const plain = row.get({ plain: true }) as EventoMembroAttributes;
  return {
    ...plain,
    valor_diaria_base: Number(plain.valor_diaria_base),
  };
}

export class EventoMembroRepository {
  async findByEventoId(eventoId: number): Promise<EventoMembroAttributes[]> {
    const rows = await EventoMembro.findAll({
      where: { evento_id: eventoId },
      order: [
        ['id', 'ASC'],
      ],
    });
    return rows.map(toAttributes);
  }

  async findById(id: number, eventoId: number): Promise<EventoMembroAttributes | null> {
    const row = await EventoMembro.findOne({ where: { id, evento_id: eventoId } });
    return row ? toAttributes(row) : null;
  }

  async findByIdOnly(id: number, transaction?: Transaction): Promise<EventoMembroAttributes | null> {
    const row = await EventoMembro.findByPk(id, { transaction });
    return row ? toAttributes(row) : null;
  }

  async findByMembroId(
    eventoId: number,
    membroId: number,
    excludeId?: number,
    transaction?: Transaction,
  ): Promise<EventoMembroAttributes | null> {
    const where: Record<string, unknown> = { evento_id: eventoId, membro_id: membroId };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await EventoMembro.findOne({ where, transaction });
    return row ? toAttributes(row) : null;
  }

  async create(
    eventoId: number,
    data: CreateEventoMembroInput & { status: EventoMembroAttributes['status'] },
    transaction?: Transaction,
  ): Promise<EventoMembroAttributes> {
    const row = await EventoMembro.create(
      {
        evento_id: eventoId,
        membro_id: data.membro_id,
        funcao_id: data.funcao_id,
        valor_diaria_base: data.valor_diaria_base,
        status: data.status,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateEventoMembroInput,
    transaction?: Transaction,
  ): Promise<EventoMembroAttributes | null> {
    const row = await EventoMembro.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<EventoMembroAttributes> = {};
    if (data.membro_id !== undefined) payload.membro_id = data.membro_id;
    if (data.funcao_id !== undefined) payload.funcao_id = data.funcao_id;
    if (data.valor_diaria_base !== undefined) payload.valor_diaria_base = data.valor_diaria_base;
    if (data.status !== undefined) payload.status = data.status;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    return toAttributes(row);
  }

  async delete(id: number, eventoId: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await EventoMembro.destroy({
      where: { id, evento_id: eventoId },
      transaction,
    });
    return deleted > 0;
  }
}

export const eventoMembroRepository = new EventoMembroRepository();
