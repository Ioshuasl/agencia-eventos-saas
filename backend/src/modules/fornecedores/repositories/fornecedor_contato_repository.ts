import type { Transaction } from 'sequelize';
import type {
  CreateFornecedorContatoInput,
  FornecedorContatoAttributes,
  UpdateFornecedorContatoInput,
} from '../interfaces/fornecedor_contato_interface.js';
import { FornecedorContato } from '../models/fornecedor_contato_model.js';

function toAttributes(
  row: InstanceType<typeof FornecedorContato>,
): FornecedorContatoAttributes {
  return row.get({ plain: true }) as FornecedorContatoAttributes;
}

export class FornecedorContatoRepository {
  async findByFornecedorId(fornecedorId: number): Promise<FornecedorContatoAttributes[]> {
    const rows = await FornecedorContato.findAll({
      where: { fornecedor_id: fornecedorId },
      order: [
        ['principal', 'DESC'],
        ['nome', 'ASC'],
      ],
    });
    return rows.map(toAttributes);
  }

  async findById(
    id: number,
    fornecedorId?: number,
  ): Promise<FornecedorContatoAttributes | null> {
    const where: Record<string, unknown> = { id };
    if (fornecedorId !== undefined) {
      where.fornecedor_id = fornecedorId;
    }
    const row = await FornecedorContato.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async create(
    fornecedorId: number,
    data: CreateFornecedorContatoInput,
    transaction: Transaction,
  ): Promise<FornecedorContatoAttributes> {
    const row = await FornecedorContato.create(
      {
        fornecedor_id: fornecedorId,
        nome: data.nome,
        telefone: data.telefone,
        cargo: data.cargo ?? null,
        email: data.email ?? null,
        principal: data.principal ?? false,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateFornecedorContatoInput,
    transaction?: Transaction,
  ): Promise<FornecedorContatoAttributes | null> {
    const row = await FornecedorContato.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<FornecedorContatoAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome;
    if (data.telefone !== undefined) payload.telefone = data.telefone;
    if (data.cargo !== undefined) payload.cargo = data.cargo;
    if (data.email !== undefined) payload.email = data.email;
    if (data.principal !== undefined) payload.principal = data.principal;

    await row.update(payload, { transaction });
    return toAttributes(row);
  }

  async setPrincipal(
    fornecedorId: number,
    contatoId: number,
    transaction: Transaction,
  ): Promise<void> {
    await FornecedorContato.update(
      { principal: false },
      { where: { fornecedor_id: fornecedorId }, transaction },
    );
    await FornecedorContato.update(
      { principal: true },
      { where: { id: contatoId, fornecedor_id: fornecedorId }, transaction },
    );
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await FornecedorContato.destroy({ where: { id }, transaction });
    return deleted > 0;
  }

  async countByFornecedorId(fornecedorId: number, transaction?: Transaction): Promise<number> {
    return FornecedorContato.count({ where: { fornecedor_id: fornecedorId }, transaction });
  }
}

export const fornecedorContatoRepository = new FornecedorContatoRepository();
