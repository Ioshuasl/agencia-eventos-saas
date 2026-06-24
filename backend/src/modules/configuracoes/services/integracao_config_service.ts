import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import {
  decryptIntegracaoValue,
  encryptIntegracaoValue,
  INTEGRACAO_VALOR_MASCARADO,
  isIntegracaoChaveSensivel,
} from '../../../shared/utils/integracao_encryption.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  INTEGRACAO_PROVEDOR,
  INTEGRACAO_PROVEDOR_VALUES,
  type IntegracaoProvedor,
} from '../enum/integracao_provedor_enum.js';
import type {
  IntegracaoConfigAttributes,
  IntegracaoConfigItemPublic,
  IntegracaoConfigListResponse,
  IntegracaoProvedorGrupo,
  UpsertIntegracaoConfigBatchInput,
  UpsertIntegracaoConfigInput,
} from '../interfaces/integracao_config_interface.js';
import { shouldPreserveIntegracaoValor } from '../schemas/integracao_config_schema.js';
import { integracaoConfigRepository } from '../repositories/integracao_config_repository.js';

function toPublicItem(row: IntegracaoConfigAttributes): IntegracaoConfigItemPublic {
  let valorPublico: string;

  if (isIntegracaoChaveSensivel(row.chave)) {
    valorPublico = INTEGRACAO_VALOR_MASCARADO;
  } else {
    try {
      valorPublico = decryptIntegracaoValue(row.valor);
    } catch {
      valorPublico = INTEGRACAO_VALOR_MASCARADO;
    }
  }

  return {
    id: row.id,
    chave: row.chave,
    valor: valorPublico,
    ativo: row.ativo,
    updated_at: row.updated_at?.toISOString() ?? new Date().toISOString(),
  };
}

function groupByProvedor(rows: IntegracaoConfigAttributes[]): IntegracaoProvedorGrupo[] {
  const grouped = new Map<IntegracaoProvedor, IntegracaoConfigItemPublic[]>();

  for (const provedor of INTEGRACAO_PROVEDOR_VALUES) {
    grouped.set(provedor, []);
  }

  for (const row of rows) {
    const items = grouped.get(row.provedor) ?? [];
    items.push(toPublicItem(row));
    grouped.set(row.provedor, items);
  }

  return INTEGRACAO_PROVEDOR_VALUES.map((provedor) => {
    const chaves = grouped.get(provedor) ?? [];
    return {
      provedor,
      ativo: chaves.length > 0 && chaves.every((item) => item.ativo),
      chaves,
    };
  });
}

export class IntegracaoConfigService {
  async listGrouped(): Promise<IntegracaoConfigListResponse> {
    const rows = await integracaoConfigRepository.findAll();
    return { integracoes: groupByProvedor(rows) };
  }

  async upsertBatch(data: UpsertIntegracaoConfigBatchInput): Promise<IntegracaoConfigListResponse> {
    await sequelize.transaction(async (transaction) => {
      for (const item of data.integracoes) {
        await this.upsertSingle(item, transaction);
      }
    });

    return this.listGrouped();
  }

  /** Consumo interno — valores descriptografados (NTF-01, etc.). */
  async getDecryptedMap(provedor: IntegracaoProvedor): Promise<Record<string, string>> {
    const rows = await integracaoConfigRepository.findAll();
    const result: Record<string, string> = {};

    for (const row of rows) {
      if (row.provedor !== provedor || !row.ativo) continue;

      try {
        result[row.chave] = decryptIntegracaoValue(row.valor);
      } catch {
        // ignora entradas corrompidas
      }
    }

    return result;
  }

  async isProvedorAtivo(provedor: IntegracaoProvedor): Promise<boolean> {
    const rows = await integracaoConfigRepository.findAll();
    const providerRows = rows.filter((row) => row.provedor === provedor);
    return providerRows.length > 0 && providerRows.every((row) => row.ativo);
  }

  /** Chaves sugeridas por provedor (documentação / UI). */
  getChavesSugeridas(provedor: IntegracaoProvedor): readonly string[] {
    switch (provedor) {
      case INTEGRACAO_PROVEDOR.EVOLUTION:
        return ['api_url', 'api_key', 'instance_name'];
      case INTEGRACAO_PROVEDOR.BRADESCO:
        return ['api_url', 'client_id', 'client_secret'];
      case INTEGRACAO_PROVEDOR.OPENAI:
        return ['api_key', 'model'];
      case INTEGRACAO_PROVEDOR.OUTRO:
        return [];
    }
  }

  private async upsertSingle(
    item: UpsertIntegracaoConfigInput,
    transaction: Transaction,
  ): Promise<void> {
    const existing = await integracaoConfigRepository.findByProvedorAndChave(
      item.provedor,
      item.chave,
      transaction,
    );

    let encryptedValor: string;

    if (shouldPreserveIntegracaoValor(item.valor)) {
      if (!existing) {
        throw new AppError(
          400,
          `Valor obrigatório ao criar integração ${item.provedor}/${item.chave}`,
        );
      }
      encryptedValor = existing.valor;
    } else {
      encryptedValor = encryptIntegracaoValue(item.valor!.trim());
    }

    await integracaoConfigRepository.upsertItem(
      {
        provedor: item.provedor,
        chave: item.chave,
        valor: encryptedValor,
        ativo: item.ativo,
      },
      transaction,
    );
  }
}

export const integracaoConfigService = new IntegracaoConfigService();
