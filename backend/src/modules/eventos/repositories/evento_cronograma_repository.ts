import { Op, type Transaction } from 'sequelize';
import type {
  CreateEventoCronogramaEtapaInput,
  EventoCronogramaEtapaAttributes,
  UpdateEventoCronogramaEtapaInput,
} from '../interfaces/evento_cronograma_interface.js';
import { EventoCronogramaEtapa } from '../models/evento_cronograma_etapa_model.js';

function toAttributes(
  row: InstanceType<typeof EventoCronogramaEtapa>,
): EventoCronogramaEtapaAttributes {
  return row.get({ plain: true }) as EventoCronogramaEtapaAttributes;
}

export class EventoCronogramaRepository {
  async findByEventoId(eventoId: number): Promise<EventoCronogramaEtapaAttributes[]> {
    const rows = await EventoCronogramaEtapa.findAll({
      where: { evento_id: eventoId },
      order: [
        ['ordem', 'ASC'],
        ['id', 'ASC'],
      ],
    });
    return rows.map(toAttributes);
  }

  async findById(
    id: number,
    eventoId: number,
  ): Promise<EventoCronogramaEtapaAttributes | null> {
    const row = await EventoCronogramaEtapa.findOne({ where: { id, evento_id: eventoId } });
    return row ? toAttributes(row) : null;
  }

  async findMaxOrdem(eventoId: number, transaction?: Transaction): Promise<number> {
    const row = await EventoCronogramaEtapa.findOne({
      where: { evento_id: eventoId },
      attributes: ['ordem'],
      order: [['ordem', 'DESC']],
      transaction,
    });
    if (!row) return 0;
    return row.get('ordem') as number;
  }

  async create(
    eventoId: number,
    data: CreateEventoCronogramaEtapaInput & { ordem: number },
    transaction?: Transaction,
  ): Promise<EventoCronogramaEtapaAttributes> {
    const row = await EventoCronogramaEtapa.create(
      {
        evento_id: eventoId,
        titulo: data.titulo,
        descricao: data.descricao ?? null,
        data_prevista: data.data_prevista,
        ordem: data.ordem,
        responsavel_user_id: data.responsavel_user_id ?? null,
        status: data.status,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateEventoCronogramaEtapaInput,
    transaction?: Transaction,
  ): Promise<EventoCronogramaEtapaAttributes | null> {
    const row = await EventoCronogramaEtapa.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<EventoCronogramaEtapaAttributes> = {};
    if (data.titulo !== undefined) payload.titulo = data.titulo;
    if (data.descricao !== undefined) payload.descricao = data.descricao;
    if (data.data_prevista !== undefined) payload.data_prevista = data.data_prevista;
    if (data.ordem !== undefined) payload.ordem = data.ordem;
    if (data.responsavel_user_id !== undefined) {
      payload.responsavel_user_id = data.responsavel_user_id;
    }
    if (data.status !== undefined) payload.status = data.status;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    return toAttributes(row);
  }

  async delete(id: number, eventoId: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await EventoCronogramaEtapa.destroy({
      where: { id, evento_id: eventoId },
      transaction,
    });
    return deleted > 0;
  }

  async deleteByEventoId(eventoId: number, transaction?: Transaction): Promise<void> {
    await EventoCronogramaEtapa.destroy({ where: { evento_id: eventoId }, transaction });
  }

  async ordemExists(
    eventoId: number,
    ordem: number,
    excludeId?: number,
    transaction?: Transaction,
  ): Promise<boolean> {
    const where: Record<string, unknown> = { evento_id: eventoId, ordem };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const count = await EventoCronogramaEtapa.count({ where, transaction });
    return count > 0;
  }
}

export const eventoCronogramaRepository = new EventoCronogramaRepository();
