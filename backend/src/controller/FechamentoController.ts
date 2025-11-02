// controllers/FechamentoController.ts

import sequelize from '../config/database';
import { 
  Evento, 
  EventoPromotora, 
  Promotora,
  DiaTrabalhoPromotora,
  AjusteDiaria,
  TipoEvento // <-- ADICIONADO
} from '../models';
import LancamentoFinanceiroController from './LancamentoFinanceiroController';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';

import { LancamentoTipoEnum } from '../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../enum/LancamentoStatusEnum';
import { AjusteDiariaTipoEnum } from '../enum/AjusteDiariaTipoEnum';

class FechamentoController {

  /**
   * Executa o fechamento financeiro das promotoras de um evento.
   */
  async fecharPagamentosPromotoras(eventoId: number, data_vencimento: Date) {
    const t = await sequelize.transaction();
    try {
      // 1. ATUALIZAR O INCLUDE para buscar o TipoEvento
      const evento = await Evento.findByPk(eventoId, {
        include: [
          // ADICIONADO: Inclui o Tipo de Evento para buscar o nome
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['nome']
          },
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            include: [
              { 
                model: Promotora, 
                as: 'promotora', 
                attributes: ['nome'] 
              },
              {
                model: DiaTrabalhoPromotora, 
                as: 'diarias',
                include: [{
                  model: AjusteDiaria,
                  as: 'ajustes'
                }]
              }
            ]
          }
        ]
      });

      if (!evento) {
        throw new Error('Evento não encontrado.');
      }
      
      if (evento.status === EventoStatusEnum.Concluido) {
        throw new Error('Este evento já foi fechado e os pagamentos já foram gerados.');
      }

      // ... (Tipagem mantida) ...
      const participacoes = (evento as any).detalhesPromotoras as (EventoPromotora & {
        promotora: Promotora;
        diarias: (DiaTrabalhoPromotora & {
          ajustes: AjusteDiaria[]
        })[]
      })[];

      if (!participacoes || participacoes.length === 0) {
        throw new Error('Nenhuma promotora para realizar o fechamento neste evento.');
      }

      // ATUALIZADO: Pega o nome do tipo de evento (ou um fallback)
      const tipoEventoNome = (evento as any).tipo_evento?.nome || `Evento #${evento.id}`;

      for (const p of participacoes) {
        const promotoraNome = p.promotora.nome;
        
        // 2. CÁLCULO DO VALOR (Lógica mantida)
        const valorAPagar = p.diarias.reduce((totalPromotora, dia) => {
          let totalDia = dia.cache_dia || 0;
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
        }, 0); 

        if (valorAPagar <= 0) continue;

        // 3. CRIAÇÃO DO LANÇAMENTO (Descrição atualizada)
        await LancamentoFinanceiroController.createLancamento({
          tipo: LancamentoTipoEnum.Pagar,
          categoria_entidade: CategoriaEntidadeEnum.Promotora,
          entidade_id: p.promotora_id,
          // ATUALIZADO: Usa o nome do tipo de evento
          descricao: `Pagamento da promotora ${promotoraNome} no evento "${tipoEventoNome}"`,
          valor: valorAPagar,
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