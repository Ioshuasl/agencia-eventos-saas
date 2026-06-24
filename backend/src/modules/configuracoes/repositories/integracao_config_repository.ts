import type { Transaction } from 'sequelize';

import type {
  IntegracaoConfigAttributes,
  UpsertIntegracaoConfigInput,
} from '../interfaces/integracao_config_interface.js';
import type { IntegracaoProvedor } from '../enum/integracao_provedor_enum.js';
import { IntegracaoConfig } from '../models/integracao_config_model.js';

function toAttributes(row: InstanceType<typeof IntegracaoConfig>): IntegracaoConfigAttributes {
  return row.get({ plain: true }) as IntegracaoConfigAttributes;
}

export class IntegracaoConfigRepository {
  async findAll(): Promise<IntegracaoConfigAttributes[]> {
    const rows = await IntegracaoConfig.findAll({
      order: [
        ['provedor', 'ASC'],
        ['chave', 'ASC'],
      ],
    });

    return rows.map(toAttributes);
  }

  async findByProvedorAndChave(
    provedor: IntegracaoProvedor,
    chave: string,
    transaction?: Transaction,
  ): Promise<IntegracaoConfigAttributes | null> {
    const row = await IntegracaoConfig.findOne({
      where: { provedor, chave },
      transaction,
    });

    return row ? toAttributes(row) : null;
  }

  async create(
    data: Pick<IntegracaoConfigAttributes, 'provedor' | 'chave' | 'valor' | 'ativo'>,
    transaction?: Transaction,
  ): Promise<IntegracaoConfigAttributes> {
    const row = await IntegracaoConfig.create(data, { transaction });
    return toAttributes(row);
  }

  async updateById(
    id: number,
    data: Partial<Pick<IntegracaoConfigAttributes, 'valor' | 'ativo'>>,
    transaction?: Transaction,
  ): Promise<IntegracaoConfigAttributes | null> {
    const row = await IntegracaoConfig.findByPk(id, { transaction });
    if (!row) return null;

    await row.update(data, { transaction });
    return toAttributes(row);
  }

  async upsertItem(
    item: UpsertIntegracaoConfigInput & { valor: string },
    transaction?: Transaction,
  ): Promise<IntegracaoConfigAttributes> {
    const existing = await this.findByProvedorAndChave(item.provedor, item.chave, transaction);

    if (existing) {
      const updated = await this.updateById(
        existing.id,
        { valor: item.valor, ativo: item.ativo },
        transaction,
      );
      if (!updated) {
        throw new Error('Falha ao atualizar integração');
      }
      return updated;
    }

    return this.create(
      {
        provedor: item.provedor,
        chave: item.chave,
        valor: item.valor,
        ativo: item.ativo,
      },
      transaction,
    );
  }
}

export const integracaoConfigRepository = new IntegracaoConfigRepository();
