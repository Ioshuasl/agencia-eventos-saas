import sequelize from '../config/database';
import { 
  Evento, 
  EventoPromotora, 
  Promotora,
  DiaTrabalhoPromotora, // <-- ADICIONADO
  AjusteDiaria          // <-- ADICIONADO
} from '../models';
import LancamentoFinanceiroController from './LancamentoFinanceiroController';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';

// Importações dos Enums (já estavam corretas)
import { LancamentoTipoEnum } from '../interfaces/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../interfaces/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../interfaces/LancamentoStatusEnum';
import { AjusteDiariaTipoEnum } from '../interfaces/AjusteDiariaTipoEnum'; // <-- ADICIONADO

class FechamentoController {

  /**
   * Executa o fechamento financeiro das promotoras de um evento,
   * calculando o total das diárias e seus ajustes (gastos/descontos),
   * e gerando as contas a pagar no sistema financeiro.
   * @param eventoId O ID do evento a ser fechado.
   * @param data_vencimento A data em que os pagamentos devem ser realizados.
   */
  async fecharPagamentosPromotoras(eventoId: number, data_vencimento: Date) {
    const t = await sequelize.transaction();
    try {
      // 1. ATUALIZAR O INCLUDE para buscar a árvore completa de dados
      const evento = await Evento.findByPk(eventoId, {
        include: [{
          model: EventoPromotora,
          as: 'detalhesPromotoras',
          include: [
            { 
              model: Promotora, 
              as: 'promotora', 
              attributes: ['nome'] 
            },
            {
              model: DiaTrabalhoPromotora, // <-- Inclui as diárias
              as: 'diarias',
              include: [{
                model: AjusteDiaria,      // <-- Inclui os ajustes de cada diária
                as: 'ajustes'
              }]
            }
          ]
        }]
      });

      if (!evento) {
        throw new Error('Evento não encontrado.');
      }
      
      if (evento.status === EventoStatusEnum.Concluido) {
        throw new Error('Este evento já foi fechado e os pagamentos já foram gerados.');
      }

      // Tipagem para o TS entender a nova estrutura profunda
      const participacoes = (evento as any).detalhesPromotoras as (EventoPromotora & {
        promotora: Promotora;
        diarias: (DiaTrabalhoPromotora & {
          ajustes: AjusteDiaria[]
        })[]
      })[];

      if (!participacoes || participacoes.length === 0) {
        throw new Error('Nenhuma promotora para realizar o fechamento neste evento.');
      }

      for (const p of participacoes) {
        const promotoraNome = p.promotora.nome;
        
        // 2. SUBSTITUIR O CÁLCULO DO VALOR
        // Remove: const valorAPagar = p.valor_pago;
        
        // Adiciona: Cálculo do total somando todas as diárias e seus ajustes
        const valorAPagar = p.diarias.reduce((totalPromotora, dia) => {
          // Começa com o cachê base do dia
          let totalDia = dia.cache_dia || 0;

          // Soma/Subtrai os ajustes (gastos/descontos)
          const totalAjustes = dia.ajustes.reduce((acc, ajuste) => {
            if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA) {
              return acc + (ajuste.valor || 0);
            }
            if (ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO) {
              return acc - (ajuste.valor || 0);
            }
            return acc;
          }, 0);

          return totalPromotora + totalDia + totalAjustes;
        }, 0); // Começa a soma total da promotora do zero

        // Se o total a pagar for 0 ou negativo, pula para a próxima
        if (valorAPagar <= 0) continue;

        // 3. A CRIAÇÃO DO LANÇAMENTO (lógica mantida, 'valorAPagar' está atualizado)
        await LancamentoFinanceiroController.createLancamento({
          tipo: LancamentoTipoEnum.Pagar,
          categoria_entidade: CategoriaEntidadeEnum.Promotora,
          entidade_id: p.promotora_id,
          descricao: `Pagamento da promotora ${promotoraNome} no evento "${evento.tipo_evento}"`,
          valor: valorAPagar, // <-- Usa o novo valor calculado
          data_vencimento,
          status: LancamentoStatusEnum.Pendente,
          evento_id: evento.id,
          evento_promotora_id: p.id
        }, t);
      }

      // 4. ATUALIZAÇÃO DO STATUS (lógica mantida)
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