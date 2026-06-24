import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import type {
  CreateFornecedorAvaliacaoInput,
  FornecedorAvaliacaoAttributes,
} from '../interfaces/fornecedor_avaliacao_interface.js';
import type { FornecedorHistoricoPublic } from '../interfaces/fornecedor_historico_interface.js';
import { fornecedorAvaliacaoRepository } from '../repositories/fornecedor_avaliacao_repository.js';
import { fornecedorService } from './fornecedor_service.js';

export class FornecedorAvaliacaoService {
  async list(fornecedorId: number): Promise<FornecedorAvaliacaoAttributes[]> {
    await fornecedorService.findById(fornecedorId);
    return fornecedorAvaliacaoRepository.findByFornecedorId(fornecedorId);
  }

  async create(
    fornecedorId: number,
    avaliadoPor: number,
    data: CreateFornecedorAvaliacaoInput,
  ): Promise<FornecedorAvaliacaoAttributes> {
    await fornecedorService.findById(fornecedorId);
    await eventosPublic.findById(data.evento_id);
    await eventosPublic.assertFornecedorInEvento(fornecedorId, data.evento_id);

    return sequelize.transaction(async (transaction) => {
      const existing = await fornecedorAvaliacaoRepository.findByFornecedorAndEvento(
        fornecedorId,
        data.evento_id,
        transaction,
      );
      if (existing) {
        throw new AppError(409, 'Fornecedor já avaliado neste evento');
      }

      return fornecedorAvaliacaoRepository.create(fornecedorId, avaliadoPor, data, transaction);
    });
  }

  async getHistorico(fornecedorId: number): Promise<FornecedorHistoricoPublic> {
    await fornecedorService.findById(fornecedorId);

    const [participacoes, avaliacoes, notaMedia] = await Promise.all([
      eventosPublic.listParticipacoesByFornecedorId(fornecedorId),
      fornecedorAvaliacaoRepository.findByFornecedorId(fornecedorId),
      fornecedorAvaliacaoRepository.getNotaMedia(fornecedorId),
    ]);

    return {
      fornecedor_id: fornecedorId,
      quantidade_projetos: participacoes.length,
      nota_media: notaMedia,
      avaliacoes,
      eventos: participacoes.map((item) => ({
        id: item.id,
        evento_id: item.evento_id,
        evento_nome: item.evento_nome,
        evento_status: item.evento_status,
        descricao: item.descricao,
        custo: item.custo,
        rota_entrega: item.rota_entrega,
        area: item.area,
      })),
    };
  }
}

export const fornecedorAvaliacaoService = new FornecedorAvaliacaoService();
