import sequelize from '../config/database';
import { 
  Evento, 
  EventoPromotora, 
  Promotora, 
  DiaTrabalhoPromotora // <-- 1. IMPORTAR O NOVO MODEL
} from '../models';
import LancamentoFinanceiroController from './LancamentoFinanceiroController';
import { EventoStatusEnum } from '../interfaces/EventoStatusEnum';

// Importações dos Enums (já estavam corretas)
import { LancamentoTipoEnum } from '../interfaces/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../interfaces/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../interfaces/LancamentoStatusEnum';

class FechamentoController {

  /**
   * Executa o fechamento financeiro das promotoras de um evento,
   * calculando o total das diárias e gerando as contas a pagar.
   * @param eventoId O ID do evento a ser fechado.
   * @param data_vencimento A data em que os pagamentos devem ser realizados.
   */
  async fecharPagamentosPromotoras(eventoId: number, data_vencimento: Date) {
    const t = await sequelize.transaction();
    try {
      // 2. ATUALIZAR O INCLUDE para buscar as diárias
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
              as: 'diarias' 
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

      // Tipagem para facilitar o acesso (TypeScript não saberá das diárias)
      const participacoes = (evento as any).detalhesPromotoras as (EventoPromotora & {
        diarias: DiaTrabalhoPromotora[],
        promotora: Promotora
      })[];

      if (!participacoes || participacoes.length === 0) {
        throw new Error('Nenhuma promotora para realizar o fechamento neste evento.');
      }

      for (const p of participacoes) {
        const promotoraNome = p.promotora.nome;
        
        // 3. SUBSTITUIR O CÁLCULO DO VALOR
        // Remove: const valorAPagar = p.valor_pago;
        
        // Adiciona: Cálculo do total somando todas as diárias
        if (!p.diarias || p.diarias.length === 0) {
          // Pula promotoras que foram alocadas mas não têm diárias
          continue; 
        }

        const valorAPagar = p.diarias.reduce((total, dia) => {
          // Calcula o total do dia (lógica do model DiaTrabalhoPromotora)
          const totalDia = (dia.cache_dia || 0) 
                         + (dia.valor_gasto_extra || 0) 
                         - (dia.valor_desconto || 0);
          return total + totalDia;
        }, 0); // Começa a soma do zero

        // Se o total a pagar for 0 ou negativo, pula para a próxima
        if (valorAPagar <= 0) continue;

        // 4. A CRIAÇÃO DO LANÇAMENTO (permanece a mesma, pois já estava correta)
        await LancamentoFinanceiroController.createLancamento({
          tipo: LancamentoTipoEnum.Pagar,
          categoria_entidade: CategoriaEntidadeEnum.Promotora,
          entidade_id: p.promotora_id,
          descricao: `Pagamento da promotora ${promotoraNome} no evento "${evento.tipo_evento}"`,
          valor: valorAPagar, // <-- Usa o novo valor calculado
          data_vencimento,
          status: LancamentoStatusEnum.Pendente,
          evento_id: evento.id,
          evento_promotora_id: p.id // <-- Linka ao 'contrato' EventoPromotora
        }, t);
      }

      // 5. ATUALIZAÇÃO DO STATUS (permanece a mesma)
      await evento.update({ status: EventoStatusEnum.Concluido }, { transaction: t });

      await t.commit();
      return { message: `Fechamento do evento ${eventoId} realizado com sucesso. ${participacoes.length} contas a pagar foram geradas (ou atualizadas).` };

    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao executar fechamento financeiro:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new FechamentoController();