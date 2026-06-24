import { Op, type Transaction } from 'sequelize';
import type {
  CreateEventoFornecedorInput,
  EventoFornecedorAttributes,
  UpdateEventoFornecedorInput,
} from '../interfaces/evento_fornecedor_interface.js';
import { EventoFornecedor } from '../models/evento_fornecedor_model.js';

function toAttributes(row: InstanceType<typeof EventoFornecedor>): EventoFornecedorAttributes {
  const plain = row.get({ plain: true }) as EventoFornecedorAttributes;
  return {
    ...plain,
    custo: Number(plain.custo),
  };
}

export class EventoFornecedorRepository {
  async findByEventoId(eventoId: number): Promise<EventoFornecedorAttributes[]> {
    const rows = await EventoFornecedor.findAll({
      where: { evento_id: eventoId },
      order: [['id', 'ASC']],
    });
    return rows.map(toAttributes);
  }

  async findById(id: number, eventoId: number): Promise<EventoFornecedorAttributes | null> {
    const row = await EventoFornecedor.findOne({ where: { id, evento_id: eventoId } });
    return row ? toAttributes(row) : null;
  }

  async findByFornecedorId(
    eventoId: number,
    fornecedorId: number,
    excludeId?: number,
    transaction?: Transaction,
  ): Promise<EventoFornecedorAttributes | null> {
    const where: Record<string, unknown> = { evento_id: eventoId, fornecedor_id: fornecedorId };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await EventoFornecedor.findOne({ where, transaction });
    return row ? toAttributes(row) : null;
  }

  async findAllByFornecedorId(fornecedorId: number): Promise<EventoFornecedorAttributes[]> {
    const rows = await EventoFornecedor.findAll({
      where: { fornecedor_id: fornecedorId },
      order: [['id', 'ASC']],
    });
    return rows.map(toAttributes);
  }

  async findAndCountAllByFornecedorId(
    fornecedorId: number,
    offset: number,
    limit: number,
  ): Promise<{ rows: EventoFornecedorAttributes[]; count: number }> {
    const { rows, count } = await EventoFornecedor.findAndCountAll({
      where: { fornecedor_id: fornecedorId },
      order: [
        ['id', 'DESC'],
      ],
      offset,
      limit,
    });
    return { rows: rows.map(toAttributes), count };
  }

  async findByFornecedorAndEvento(
    fornecedorId: number,
    eventoId: number,
  ): Promise<EventoFornecedorAttributes | null> {
    const row = await EventoFornecedor.findOne({
      where: { fornecedor_id: fornecedorId, evento_id: eventoId },
    });
    return row ? toAttributes(row) : null;
  }

  async existsByFornecedorAndEvento(
    fornecedorId: number,
    eventoId: number,
    transaction?: Transaction,
  ): Promise<boolean> {
    const row = await EventoFornecedor.findOne({
      where: { fornecedor_id: fornecedorId, evento_id: eventoId },
      attributes: ['id'],
      transaction,
    });
    return row !== null;
  }

  async create(
    eventoId: number,
    data: CreateEventoFornecedorInput,
    transaction?: Transaction,
  ): Promise<EventoFornecedorAttributes> {
    const row = await EventoFornecedor.create(
      {
        evento_id: eventoId,
        fornecedor_id: data.fornecedor_id,
        descricao: data.descricao,
        custo: data.custo,
        rota_entrega: data.rota_entrega ?? null,
        area: data.area ?? null,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateEventoFornecedorInput,
    transaction?: Transaction,
  ): Promise<EventoFornecedorAttributes | null> {
    const row = await EventoFornecedor.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<EventoFornecedorAttributes> = {};
    if (data.fornecedor_id !== undefined) payload.fornecedor_id = data.fornecedor_id;
    if (data.descricao !== undefined) payload.descricao = data.descricao;
    if (data.custo !== undefined) payload.custo = data.custo;
    if (data.rota_entrega !== undefined) payload.rota_entrega = data.rota_entrega;
    if (data.area !== undefined) payload.area = data.area;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    return toAttributes(row);
  }

  async delete(id: number, eventoId: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await EventoFornecedor.destroy({
      where: { id, evento_id: eventoId },
      transaction,
    });
    return deleted > 0;
  }
}

export const eventoFornecedorRepository = new EventoFornecedorRepository();
