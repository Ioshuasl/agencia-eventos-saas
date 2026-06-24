import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import { ORCAMENTO_STATUS } from '../enum/index.js';
import type {
  AprovarOrcamentoInput,
  AprovarOrcamentoResult,
} from '../interfaces/aprovar_orcamento_interface.js';
import { orcamentoRepository } from '../repositories/orcamento_repository.js';
import { orcamentoService } from './orcamento_service.js';

const APROVABLE_STATUSES = new Set<string>([
  ORCAMENTO_STATUS.RASCUNHO,
  ORCAMENTO_STATUS.PENDENTE,
]);

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export class AprovarOrcamentoService {
  async aprovar(orcamentoId: number, data: AprovarOrcamentoInput): Promise<AprovarOrcamentoResult> {
    const orcamento = await orcamentoService.findById(orcamentoId);
    this.assertApprovable(orcamento.status);
    await eventosPublic.assertNoActiveEventoForOrcamento(orcamentoId);

    const valorTotal = data.valor_total ?? orcamento.valor_total;
    if (valorTotal <= 0) {
      throw new AppError(400, 'valor_total deve ser maior que zero');
    }

    if (data.parcelas?.length) {
      this.assertParcelasSum(valorTotal, data.parcelas);
    }

    return sequelize.transaction(async (transaction) => {
      const approved = await orcamentoRepository.markAsApproved(orcamentoId, transaction);

      const evento = await eventosPublic.createInTransaction(
        {
          orcamento_id: orcamentoId,
          nome: data.nome ?? orcamento.nome_evento,
          descricao: data.descricao !== undefined ? data.descricao : orcamento.descricao,
          data_inicio: data.data_inicio,
          data_fim: data.data_fim,
          duracao_tipo: data.duracao_tipo,
          valor_previsto: valorTotal,
        },
        transaction,
      );

      const receita = await financeiroPublic.createReceitaInTransaction(
        {
          evento_id: evento.id,
          cliente_id: orcamento.cliente_id,
          orcamento_id: orcamentoId,
          valor_total: valorTotal,
          parcelas: data.parcelas,
        },
        transaction,
      );

      return { orcamento: approved, evento, receita };
    });
  }

  private assertApprovable(status: string): void {
    if (status === ORCAMENTO_STATUS.APROVADO) {
      throw new AppError(409, 'Orçamento já está aprovado');
    }
    if (status === ORCAMENTO_STATUS.CANCELADO) {
      throw new AppError(409, 'Orçamento cancelado não pode ser aprovado');
    }
    if (!APROVABLE_STATUSES.has(status)) {
      throw new AppError(409, 'Orçamento não pode ser aprovado neste status');
    }
  }

  private assertParcelasSum(valorTotal: number, parcelas: Array<{ valor: number }>): void {
    const sum = roundMoney(parcelas.reduce((acc, parcela) => acc + parcela.valor, 0));
    if (sum !== roundMoney(valorTotal)) {
      throw new AppError(400, 'A soma das parcelas deve ser igual ao valor_total da receita');
    }
  }
}

export const aprovarOrcamentoService = new AprovarOrcamentoService();
