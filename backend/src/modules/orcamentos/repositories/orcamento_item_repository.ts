import type { Transaction } from 'sequelize';
import type {
  CreateOrcamentoItemInput,
  OrcamentoItemAttributes,
  UpdateOrcamentoItemInput,
} from '../interfaces/orcamento_item_interface.js';
import { OrcamentoItem } from '../models/orcamento_item_model.js';

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number.parseFloat(value);
  return 0;
}

function toAttributes(row: InstanceType<typeof OrcamentoItem>): OrcamentoItemAttributes {
  const plain = row.get({ plain: true }) as OrcamentoItemAttributes;
  return {
    ...plain,
    valor_unitario: toNumber(plain.valor_unitario),
  };
}

export class OrcamentoItemRepository {
  async findByOrcamentoId(orcamentoId: number): Promise<OrcamentoItemAttributes[]> {
    const rows = await OrcamentoItem.findAll({
      where: { orcamento_id: orcamentoId },
      order: [['id', 'ASC']],
    });
    return rows.map(toAttributes);
  }

  async findById(id: number, orcamentoId: number): Promise<OrcamentoItemAttributes | null> {
    const row = await OrcamentoItem.findOne({ where: { id, orcamento_id: orcamentoId } });
    return row ? toAttributes(row) : null;
  }

  async create(
    orcamentoId: number,
    data: CreateOrcamentoItemInput,
    transaction?: Transaction,
  ): Promise<OrcamentoItemAttributes> {
    const row = await OrcamentoItem.create(
      {
        orcamento_id: orcamentoId,
        descricao: data.descricao,
        quantidade: data.quantidade,
        valor_unitario: data.valor_unitario,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateOrcamentoItemInput,
    transaction?: Transaction,
  ): Promise<OrcamentoItemAttributes | null> {
    const row = await OrcamentoItem.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<OrcamentoItemAttributes> = {};
    if (data.descricao !== undefined) payload.descricao = data.descricao;
    if (data.quantidade !== undefined) payload.quantidade = data.quantidade;
    if (data.valor_unitario !== undefined) payload.valor_unitario = data.valor_unitario;

    if (Object.keys(payload).length > 0) {
      await row.update(payload, { transaction });
    }

    return toAttributes(row);
  }

  async delete(id: number, orcamentoId: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await OrcamentoItem.destroy({
      where: { id, orcamento_id: orcamentoId },
      transaction,
    });
    return deleted > 0;
  }
}

export const orcamentoItemRepository = new OrcamentoItemRepository();
