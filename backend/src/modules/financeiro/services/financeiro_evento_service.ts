import { eventosPublic } from '../../eventos/eventos_public.js';
import type { FinanceiroEventoConsolidado } from '../interfaces/financeiro_evento_interface.js';
import { despesaRepository } from '../repositories/despesa_repository.js';
import { pagamentoMembroRepository } from '../repositories/pagamento_membro_repository.js';
import { receitaRepository } from '../repositories/receita_repository.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export class FinanceiroEventoService {
  async getConsolidadoPorEvento(eventoId: number): Promise<FinanceiroEventoConsolidado> {
    const evento = await eventosPublic.findById(eventoId);

    const [receitas, despesas, pagamentos_membros, budget] = await Promise.all([
      receitaRepository.findAllByEventoId(eventoId),
      despesaRepository.findAllByEventoId(eventoId),
      pagamentoMembroRepository.findAllByEventoId(eventoId),
      eventosPublic.getBudgetResumo(eventoId),
    ]);

    const totalReceitas = roundMoney(receitas.reduce((sum, r) => sum + r.valor_total, 0));
    const totalDespesas = roundMoney(despesas.reduce((sum, d) => sum + d.valor, 0));
    const pagamentosSaldoPendente = roundMoney(
      pagamentos_membros.reduce((sum, p) => sum + p.saldo, 0),
    );
    const margem = roundMoney(totalReceitas - totalDespesas - pagamentosSaldoPendente);

    return {
      evento_id: eventoId,
      evento: {
        id: evento.id,
        nome: evento.nome,
        status: evento.status,
        valor_previsto: roundMoney(evento.valor_previsto),
        valor_realizado: roundMoney(evento.valor_realizado),
      },
      receitas,
      despesas,
      pagamentos_membros,
      budget,
      totais: {
        receitas: totalReceitas,
        despesas: totalDespesas,
        pagamentos_saldo_pendente: pagamentosSaldoPendente,
        margem,
      },
    };
  }
}

export const financeiroEventoService = new FinanceiroEventoService();
