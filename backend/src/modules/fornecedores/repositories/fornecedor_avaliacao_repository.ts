import type { Transaction } from 'sequelize';
import type {
  CreateFornecedorAvaliacaoInput,
  FornecedorAvaliacaoAttributes,
} from '../interfaces/fornecedor_avaliacao_interface.js';
import { FornecedorAvaliacao } from '../models/fornecedor_avaliacao_model.js';

function toAttributes(row: InstanceType<typeof FornecedorAvaliacao>): FornecedorAvaliacaoAttributes {
  return row.get({ plain: true }) as FornecedorAvaliacaoAttributes;
}

export class FornecedorAvaliacaoRepository {
  async findByFornecedorId(fornecedorId: number): Promise<FornecedorAvaliacaoAttributes[]> {
    const rows = await FornecedorAvaliacao.findAll({
      where: { fornecedor_id: fornecedorId },
      order: [
        ['avaliado_em', 'DESC'],
        ['id', 'DESC'],
      ],
    });
    return rows.map(toAttributes);
  }

  async findByFornecedorAndEvento(
    fornecedorId: number,
    eventoId: number,
    transaction?: Transaction,
  ): Promise<FornecedorAvaliacaoAttributes | null> {
    const row = await FornecedorAvaliacao.findOne({
      where: { fornecedor_id: fornecedorId, evento_id: eventoId },
      transaction,
    });
    return row ? toAttributes(row) : null;
  }

  async getNotaMedia(fornecedorId: number): Promise<number | null> {
    const result = (await FornecedorAvaliacao.findOne({
      where: { fornecedor_id: fornecedorId },
      attributes: [[FornecedorAvaliacao.sequelize!.fn('AVG', FornecedorAvaliacao.sequelize!.col('nota')), 'media']],
      raw: true,
    })) as { media: string | null } | null;

    if (!result?.media) return null;
    return Math.round(Number(result.media) * 100) / 100;
  }

  async create(
    fornecedorId: number,
    avaliadoPor: number,
    data: CreateFornecedorAvaliacaoInput,
    transaction?: Transaction,
  ): Promise<FornecedorAvaliacaoAttributes> {
    const row = await FornecedorAvaliacao.create(
      {
        fornecedor_id: fornecedorId,
        evento_id: data.evento_id,
        nota: data.nota,
        comentario: data.comentario ?? null,
        avaliado_por: avaliadoPor,
        avaliado_em: new Date(),
      },
      { transaction },
    );
    return toAttributes(row);
  }
}

export const fornecedorAvaliacaoRepository = new FornecedorAvaliacaoRepository();
