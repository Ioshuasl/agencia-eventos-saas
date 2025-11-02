// controllers/RelatorioController.ts

import {
  Evento,
  EventoPromotora,
  Promotora,
  RegistroPonto,
  EventoFornecedor,
  Cliente,
  Avaliacao,
  LancamentoFinanceiro,
  DiaTrabalhoPromotora,
  AjusteDiaria,
  RespostaFormulario,
  CampoFormulario,
  TipoEvento // <-- ADICIONADO
} from '../models';
import { AjusteDiariaTipoEnum } from '../enum/AjusteDiariaTipoEnum';
import sequelize from '../config/database';
import { Op } from 'sequelize';

class RelatorioController {

  /**
   * Gera um relatório detalhado das atividades e finanças de todas as promotoras em um evento,
   * baseado nas diárias de trabalho e seus ajustes.
   */
  async gerarRelatorioAtividadesPromotoras(eventoId: number) {
    try {
      // 1. A consulta principal agora busca a árvore completa + TipoEvento
      const evento = await Evento.findByPk(eventoId, {
        attributes: ['id'], // <-- 'tipo_evento' removido daqui
        include: [
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['nome_fantasia']
          },
          // ADICIONADO: Inclui o Tipo de Evento para buscar o nome
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['nome']
          },
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            // ... (includes de promotoras, diarias, etc. mantidos) ...
            attributes: ['id'], 
            include: [
              {
                model: Promotora,
                as: 'promotora',
                attributes: ['id', 'nome'],
              },
              {
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [
                  {
                    model: AjusteDiaria, 
                    as: 'ajustes'
                  },
                  {
                    model: RespostaFormulario, 
                    as: 'respostas_formulario',
                    include: [{ model: CampoFormulario, as: 'campo', attributes: ['label'] }]
                  }
                ]
              }
            ]
          }
        ],
        order: [
          // ... (ordem mantida) ...
          [{ model: EventoPromotora, as: 'detalhesPromotoras' }, 'id', 'ASC'],
          [
            { model: EventoPromotora, as: 'detalhesPromotoras' },
            { model: DiaTrabalhoPromotora, as: 'diarias' },
            'data_trabalho', 'ASC'
          ]
        ]
      });

      if (!evento) {
        throw new Error('Evento não encontrado.');
      }

      // ... (Tipagem e lógica de processamento mantidas) ...
      // Tipagem para o TS entender a nova estrutura profunda
      const participacoes = (evento as any).detalhesPromotoras as (EventoPromotora & {
        promotora: Promotora;
        diarias: (DiaTrabalhoPromotora & {
          ajustes: AjusteDiaria[];
          respostas_formulario: (RespostaFormulario & { campo: CampoFormulario })[];
        })[]
      })[] || [];

      // 2. Lógica de processamento refatorada
      const relatorioPromotoras = participacoes.map(p => {
        const { promotora, diarias } = p;

        // 2a. Mapeia os detalhes de cada diária
        const detalhesDosDias = diarias.map(dia => {
          
          const totalAjustes = dia.ajustes.reduce((acc, ajuste) => {
            if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA) {
              return acc + (ajuste.valor || 0);
            }
            if (ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO) {
              return acc - (ajuste.valor || 0);
            }
            return acc;
          }, 0);

          const totalDia = (dia.cache_dia || 0) + totalAjustes;

          return {
            data: dia.data_trabalho,
            horario_entrada: dia.horario_entrada,
            horario_saida: dia.horario_saida,
            horas_trabalhadas: dia.horas_trabalhadas,
            cache_dia: dia.cache_dia,
            ajustes_do_dia: dia.ajustes.map(a => ({
              tipo: a.tipo,
              descricao: a.descricao,
              valor: a.valor
            })),
            total_dia: totalDia,
            respostas_formulario: dia.respostas_formulario.map(r => ({
              pergunta: r.campo.label,
              resposta: r.resposta
            }))
          };
        });

        // 2b. Calcula os totais financeiros somando as diárias
        const financeiroPromotora = detalhesDosDias.reduce((acc, dia) => {
          acc.cache_total += (dia.cache_dia || 0);
          
          dia.ajustes_do_dia.forEach(ajuste => {
            if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA) {
              acc.gastos_extras_total += (ajuste.valor || 0);
            }
            if (ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO) {
              acc.descontos_total += (ajuste.valor || 0);
            }
          });
          
          acc.valor_final_calculado += dia.total_dia;
          return acc;
        }, {
          cache_total: 0,
          gastos_extras_total: 0,
          descontos_total: 0,
          valor_final_calculado: 0
        });

        // 2c. Calcula o total de horas somando as diárias
        const totalHorasTrabalhadas = diarias.reduce((acc, dia) => {
          return acc + (dia.horas_trabalhadas || 0);
        }, 0);

        return {
          promotora_id: promotora?.id,
          nome_promotora: promotora?.nome,
          financeiro_promotora: financeiroPromotora,
          total_horas_trabalhadas: totalHorasTrabalhadas.toFixed(2),
          dias_trabalhados: detalhesDosDias 
        };
      });
      // --- Fim da lógica de processamento ---


      return {
        evento_id: evento.id,
        // ATUALIZADO: Acessa o nome do tipo de evento
        tipo_evento: (evento as any).tipo_evento?.nome,
        cliente: (evento as any).cliente?.nome_fantasia,
        relatorio_promotoras: relatorioPromotoras
      };

    } catch (error: any) {
      console.error("Erro ao gerar relatório de atividades:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Gera um relatório financeiro consolidado para um evento.
   */
  async gerarRelatorioFinanceiroEvento(eventoId: number) {
    try {
      // ATUALIZADO: Inclui TipoEvento para buscar o nome
      const evento = await Evento.findByPk(eventoId, {
        include: [{
          model: TipoEvento,
          as: 'tipo_evento',
          attributes: ['nome']
        }]
      });
      if (!evento) throw new Error('Evento não encontrado.');

      // ... (lógica de custo de fornecedores mantida) ...
      const custoFornecedores = (await EventoFornecedor.sum('valor', {
        where: { evento_id: eventoId }
      })) || 0;

      // ... (lógica de custo de promotoras mantida) ...
      const alocacoes = await EventoPromotora.findAll({
        where: { evento_id: eventoId },
        include: [{ 
          model: DiaTrabalhoPromotora, 
          as: 'diarias',
          include: [{ model: AjusteDiaria, as: 'ajustes' }]
        }]
      });
      const custoPromotoras = alocacoes.reduce((totalEvento, alocacao) => {
        const totalPromotora = (alocacao as any).diarias.reduce((totalDiarias: number, dia: any) => {
          const totalAjustes = dia.ajustes.reduce((acc: number, ajuste: AjusteDiaria) => {
            if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA) return acc + (ajuste.valor || 0);
            if (ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO) return acc - (ajuste.valor || 0);
            return acc;
          }, 0);
          return totalDiarias + (dia.cache_dia || 0) + totalAjustes;
        }, 0);
        return totalEvento + totalPromotora;
      }, 0);
      // ----------------------------------------------------
      
      const despesasTotais = custoFornecedores + custoPromotoras;
      const lucroCalculado = evento.valor - despesasTotais;

      return {
        evento_id: evento.id,
        // ATUALIZADO: Acessa o nome do tipo de evento
        tipo_evento: (evento as any).tipo_evento?.nome,
        receita: {
          valor_contratado: evento.valor,
          valor_efetivamente_recebido: evento.valor_recebido,
        },
        despesas: {
          custo_total_fornecedores: custoFornecedores,
          custo_total_promotoras: custoPromotoras,
          despesas_totais: despesasTotais,
        },
        resultado: {
          lucro_final_calculado: lucroCalculado,
        }
      };
    } catch (error: any) {
      console.error("Erro ao gerar relatório financeiro:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * @Objetivo Gerar um ranking de clientes baseado em receita e volume de eventos.
   * @Dados (Sem alterações, este método não foi afetado)
   */
  async gerarRelatorioAnaliseClientes() {
    // ... (lógica original mantida)
    try {
      const clientes = await Cliente.findAll({
        attributes: [
          'id',
          'nome_fantasia',
          [sequelize.fn('COUNT', sequelize.col('eventos.id')), 'total_eventos'],
          [sequelize.fn('SUM', sequelize.col('eventos.valor')), 'receita_total']
        ],
        include: [
          { model: Evento, as: 'eventos', attributes: [] },
          { model: Avaliacao, as: 'avaliacoes', attributes: [] }
        ],
        group: ['cliente.id'],
        order: [[sequelize.literal('receita_total'), 'DESC']],
        subQuery: false
      });

      for (const cliente of clientes) {
        const media = await Avaliacao.findOne({
          attributes: [[sequelize.fn('AVG', sequelize.col('nota')), 'media_avaliacoes']],
          where: { entidade_id: cliente.id, entidade_tipo: 'cliente' }
        });
        (cliente as any).dataValues.media_avaliacoes = parseFloat(media?.get('media_avaliacoes') as string || '0').toFixed(2);
      }
      
      return clientes;
    } catch (error: any) {
      console.error("Erro ao gerar relatório de análise de clientes:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * @Objetivo Analisar a rentabilidade de cada tipo de evento.
   * @Dados Mostra a receita total, custo total e lucro para cada 'tipo_evento'.
   */
  async gerarRelatorioRentabilidadePorTipo() {
    try {
      // 1. Include refatorado para buscar a árvore de custos E o nome do tipo
      const eventos = await Evento.findAll({
        include: [
          // ADICIONADO: Inclui TipoEvento para buscar o nome
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['nome']
          },
          { 
            model: EventoPromotora, 
            as: 'detalhesPromotoras', 
            // ... (includes de promotoras/diarias/ajustes mantidos) ...
            attributes: ['id'],
            include: [{
              model: DiaTrabalhoPromotora,
              as: 'diarias',
              attributes: ['cache_dia'],
              include: [{
                model: AjusteDiaria,
                as: 'ajustes',
                attributes: ['tipo', 'valor']
              }]
            }]
          },
          { 
            model: EventoFornecedor, 
            as: 'detalhesFornecedores', 
            attributes: ['valor'] 
          }
        ]
      });

      const relatorio: { [key: string]: any } = {};

      for (const evento of eventos) {
        // ATUALIZADO: Usa o nome do tipo de evento para agrupar
        const tipo = (evento as any).tipo_evento?.nome;
        
        // Pula eventos sem tipo (caso existam dados antigos)
        if (!tipo) continue; 

        if (!relatorio[tipo]) {
          relatorio[tipo] = {
            tipo_evento: tipo,
            quantidade_eventos: 0,
            receita_total: 0,
            custo_total: 0,
            lucro_total: 0
          };
        }

        // 2. Custo de Promotoras (lógica mantida)
        const custoPromotoras = (evento as any).detalhesPromotoras.reduce((totalEvento: number, alocacao: any) => {
          const totalPromotora = alocacao.diarias.reduce((totalDiarias: number, dia: any) => {
            const totalAjustes = dia.ajustes.reduce((acc: number, ajuste: AjusteDiaria) => {
              if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA) return acc + (ajuste.valor || 0);
              if (ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO) return acc - (ajuste.valor || 0);
              return acc;
            }, 0);
            return totalDiarias + (dia.cache_dia || 0) + totalAjustes;
          }, 0);
          return totalEvento + totalPromotora;
        }, 0);
        // ---------------------------------------------

        const custoFornecedores = (evento as any).detalhesFornecedores.reduce((acc: number, f: any) => acc + parseFloat(f.valor), 0);
        const custoTotalEvento = custoPromotoras + custoFornecedores;
        const lucroEvento = parseFloat((evento as any).valor) - custoTotalEvento;

        relatorio[tipo].quantidade_eventos += 1;
        relatorio[tipo].receita_total += parseFloat((evento as any).valor);
        relatorio[tipo].custo_total += custoTotalEvento;
        relatorio[tipo].lucro_total += lucroEvento;
      }
      
      return Object.values(relatorio).map(r => ({
        ...r,
        margem_lucro_media: r.receita_total > 0 ? ((r.lucro_total / r.receita_total) * 100).toFixed(2) + '%' : 'N/A'
      }));

    } catch (error: any) {
      console.error("Erro ao gerar relatório de rentabilidade:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }


  /**
   * @Objetivo Fornecer uma visão completa do fluxo de caixa em um período.
   * @Dados (Sem alterações, este método não foi afetado)
   */
  async gerarRelatorioFluxoDeCaixa(dataInicio: Date, dataFim: Date) {
    // ... (lógica original mantida)
    try {
      const totalRecebido = (await LancamentoFinanceiro.sum('valor', {
        where: { tipo: 'receber', status: 'recebido', data_liquidacao: { [Op.between]: [dataInicio, dataFim] } }
      })) || 0;

      const totalPago = (await LancamentoFinanceiro.sum('valor', {
        where: { tipo: 'pagar', status: 'pago', data_liquidacao: { [Op.between]: [dataInicio, dataFim] } }
      })) || 0;

      const contasAReceber = await LancamentoFinanceiro.findAll({
        where: { tipo: 'receber', status: 'pendente', data_vencimento: { [Op.lte]: dataFim } }
      });
      
      const contasAPagar = await LancamentoFinanceiro.findAll({
        where: { tipo: 'pagar', status: 'pendente', data_vencimento: { [Op.lte]: dataFim } }
      });

      const totalAReceber = contasAReceber.reduce((acc, l) => acc + parseFloat(l.valor as any), 0);
      const totalAPagar = contasAPagar.reduce((acc, l) => acc + parseFloat(l.valor as any), 0);

      return {
        periodo: {
          inicio: dataInicio.toISOString().split('T')[0],
          fim: dataFim.toISOString().split('T')[0],
        },
        realizado: {
          total_recebido: totalRecebido,
          total_pago: totalPago,
          saldo_do_periodo: totalRecebido - totalPago,
        },
        pendente: {
          total_a_receber: totalAReceber,
          total_a_pagar: totalAPagar,
          detalhes_a_receber: contasAReceber,
          detalhes_a_pagar: contasAPagar,
        }
      };

    } catch (error: any) {
      console.error("Erro ao gerar relatório de fluxo de caixa:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new RelatorioController();