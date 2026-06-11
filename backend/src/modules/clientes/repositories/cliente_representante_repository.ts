import type { Transaction } from 'sequelize';
import { Op } from 'sequelize';
import { onlyDigits } from '../../../shared/utils/normalize_login.js';
import type {
  ClienteRepresentanteAttributes,
  CreateClienteRepresentanteInput,
  UpdateClienteRepresentanteInput,
} from '../interfaces/cliente_representante_interface.js';
import { ClientePjRepresentante } from '../models/cliente_representante_model.js';

function toAttributes(
  row: InstanceType<typeof ClientePjRepresentante>,
): ClienteRepresentanteAttributes {
  return row.get({ plain: true }) as ClienteRepresentanteAttributes;
}

export class ClienteRepresentanteRepository {
  async findByClienteId(clienteId: number): Promise<ClienteRepresentanteAttributes[]> {
    const rows = await ClientePjRepresentante.findAll({
      where: { cliente_id: clienteId },
      order: [
        ['principal', 'DESC'],
        ['nome', 'ASC'],
      ],
    });
    return rows.map(toAttributes);
  }

  async findById(
    id: number,
    clienteId?: number,
  ): Promise<ClienteRepresentanteAttributes | null> {
    const where: Record<string, unknown> = { id };
    if (clienteId !== undefined) {
      where.cliente_id = clienteId;
    }
    const row = await ClientePjRepresentante.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async findByCpf(cpf: string, excludeId?: number): Promise<ClienteRepresentanteAttributes | null> {
    const digits = onlyDigits(cpf);
    const row = await ClientePjRepresentante.findOne({ where: { cpf: digits } });
    if (!row) return null;
    const attrs = toAttributes(row);
    if (excludeId !== undefined && attrs.id === excludeId) return null;
    return attrs;
  }

  async findByUserId(userId: number, excludeId?: number): Promise<ClienteRepresentanteAttributes | null> {
    const row = await ClientePjRepresentante.findOne({ where: { user_id: userId } });
    if (!row) return null;
    const attrs = toAttributes(row);
    if (excludeId !== undefined && attrs.id === excludeId) return null;
    return attrs;
  }

  async create(
    clienteId: number,
    data: CreateClienteRepresentanteInput,
    transaction: Transaction,
  ): Promise<ClienteRepresentanteAttributes> {
    const row = await ClientePjRepresentante.create(
      {
        cliente_id: clienteId,
        user_id: data.user_id ?? null,
        nome: data.nome,
        cpf: onlyDigits(data.cpf),
        telefone: data.telefone ?? null,
        email: data.email ?? null,
        cargo: data.cargo ?? null,
        principal: data.principal ?? false,
        ativo: data.ativo ?? true,
      },
      { transaction },
    );
    return toAttributes(row);
  }

  async update(
    id: number,
    data: UpdateClienteRepresentanteInput,
    transaction?: Transaction,
  ): Promise<ClienteRepresentanteAttributes | null> {
    const row = await ClientePjRepresentante.findByPk(id, { transaction });
    if (!row) return null;

    const payload: Partial<ClienteRepresentanteAttributes> = {};
    if (data.nome !== undefined) payload.nome = data.nome;
    if (data.cpf !== undefined) payload.cpf = onlyDigits(data.cpf);
    if (data.telefone !== undefined) payload.telefone = data.telefone;
    if (data.email !== undefined) payload.email = data.email;
    if (data.cargo !== undefined) payload.cargo = data.cargo;
    if (data.principal !== undefined) payload.principal = data.principal;
    if (data.ativo !== undefined) payload.ativo = data.ativo;
    if (data.user_id !== undefined) payload.user_id = data.user_id;

    await row.update(payload, { transaction });
    return toAttributes(row);
  }

  async clearPrincipalExcept(
    clienteId: number,
    exceptId: number,
    transaction: Transaction,
  ): Promise<void> {
    await ClientePjRepresentante.update(
      { principal: false },
      {
        where: { cliente_id: clienteId, id: { [Op.ne]: exceptId } },
        transaction,
      },
    );
  }

  async setPrincipal(clienteId: number, representanteId: number, transaction: Transaction): Promise<void> {
    await ClientePjRepresentante.update(
      { principal: false },
      { where: { cliente_id: clienteId }, transaction },
    );
    await ClientePjRepresentante.update(
      { principal: true },
      { where: { id: representanteId, cliente_id: clienteId }, transaction },
    );
  }

  async delete(id: number, transaction?: Transaction): Promise<boolean> {
    const deleted = await ClientePjRepresentante.destroy({ where: { id }, transaction });
    return deleted > 0;
  }
}

export const clienteRepresentanteRepository = new ClienteRepresentanteRepository();
