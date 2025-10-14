import sequelize from '../config/database';
import { Evento, EventoPromotora, Promotora } from '../models';
import LancamentoFinanceiroController from './LancamentoFinanceiroController';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';

// ---- 1. ADICIONE A IMPORTAÇÃO DOS ENUMS NECESSÁRIOS ----
import { LancamentoTipoEnum } from '../interfaces/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../interfaces/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../interfaces/LancamentoStatusEnum';

class FechamentoController {

  /**
   * Executa o fechamento financeiro das promotoras de um evento,
   * gerando as contas a pagar no sistema financeiro.
   * @param eventoId O ID do evento a ser fechado.
   * @param data_vencimento A data em que os pagamentos devem ser realizados.
   */
  async fecharPagamentosPromotoras(eventoId: number, data_vencimento: Date) {
    const t = await sequelize.transaction();
    try {
      const evento = await Evento.findByPk(eventoId, {
        include: [{
          model: EventoPromotora,
          as: 'detalhesPromotoras',
          include: [{ model: Promotora, as: 'promotora', attributes: ['nome'] }]
        }]
      });

      if (!evento) {
        throw new Error('Evento não encontrado.');
      }
      
      if (evento.status === EventoStatusEnum.Concluido) {
        throw new Error('Este evento já foi fechado e os pagamentos já foram gerados.');
      }

      const participacoes = (evento as any).detalhesPromotoras;
      if (!participacoes || participacoes.length === 0) {
        throw new Error('Nenhuma promotora para realizar o fechamento neste evento.');
      }

      for (const p of participacoes) {
        const promotoraNome = (p as any).promotora.nome;
        const valorAPagar = p.valor_pago;

        if (valorAPagar <= 0) continue;

        // ---- 2. CORREÇÃO: USE OS ENUMS EM VEZ DAS STRINGS ----
        await LancamentoFinanceiroController.createLancamento({
          tipo: LancamentoTipoEnum.Pagar,
          categoria_entidade: CategoriaEntidadeEnum.Promotora,
          entidade_id: p.promotora_id,
          descricao: `Pagamento da promotora ${promotoraNome} no evento "${evento.tipo_evento}"`,
          valor: valorAPagar,
          data_vencimento,
          status: LancamentoStatusEnum.Pendente,
          evento_id: evento.id,
          evento_promotora_id: p.id
        }, t);
      }

      await evento.update({ status: EventoStatusEnum.Concluido }, { transaction: t });

      await t.commit();
      return { message: `Fechamento do evento ${eventoId} realizado com sucesso. ${participacoes.length} contas a pagar foram geradas.` };

    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao executar fechamento financeiro:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new FechamentoController();