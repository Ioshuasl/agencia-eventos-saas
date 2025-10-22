import {
  Evento,
  EventoPromotora,
  Promotora,
  RegistroPonto, // Mantido caso o log bruto seja necessário
  EventoFornecedor,
  Cliente,
  Avaliacao,
  LancamentoFinanceiro,
  DiaTrabalhoPromotora, // <-- ADICIONADO
  RespostaFormulario,  // <-- ADICIONADO
  CampoFormulario      // <-- ADICIONADO (para incluir perguntas)
} from '../models';
// import { TipoRegistroEnum } from '../interfaces/TipoRegistroEnum'; // Removido, usaremos as diárias
import sequelize from '../config/database';
import { Op } from 'sequelize';

class RelatorioController {

  /**
   * Gera um relatório detalhado das atividades e finanças de todas as promotoras em um evento,
   * baseado nas diárias de trabalho.
   */
  async gerarRelatorioAtividadesPromotoras(eventoId: number) {
    try {
      const evento = await Evento.findByPk(eventoId, {
        attributes: ['id', 'tipo_evento'],
        include: [
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['nome_fantasia']
          },
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            attributes: ['id'], // Não precisamos mais dos campos financeiros aqui
            include: [
              {
                model: Promotora,
                as: 'promotora',
                attributes: ['id', 'nome'],
              },
              {
                // Incluímos o novo model de Diárias
                model: DiaTrabalhoPromotora,
                as: 'diarias',
                include: [
                  {
                    // Incluímos as respostas de formulário de cada diária
                    model: RespostaFormulario,
                    as: 'respostas_formulario',
                    include: [
                      {
                        model: CampoFormulario,
                        as: 'campo',
                        attributes: ['label', 'tipo_campo'] // Para sabermos a pergunta
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ],
        order: [
          [{ model: EventoPromotora, as: 'detalhesPromotoras' }, 'id', 'ASC'],
          // Ordena as diárias pela data
          [
            { model: EventoPromotora, as: 'detalhesPromotoras' }, 
            { model: DiaTrabalhoPromotora, as: 'diarias' }, 
            'data_trabalho', 
            'ASC'
          ]
        ]
      });

      if (!evento) {
        throw new Error('Evento não encontrado.');
      }

      // Tipagem para o TS entender a nova estrutura
      const participacoes = (evento as any).detalhesPromotoras as (EventoPromotora & {
        promotora: Promotora;
        diarias: (DiaTrabalhoPromotora & {
          respostas_formulario: (RespostaFormulario & {
            campo: CampoFormulario
          })[];
        })[];
      })[] || [];

      const relatorioPromotoras = participacoes.map(p => {
        const { promotora, diarias } = p;

        // 1. Mapeia os detalhes de cada diária
        const detalhesDosDias = diarias.map(dia => ({
          data: dia.data_trabalho,
          horario_entrada: dia.horario_entrada,
          horario_saida: dia.horario_saida,
          horas_trabalhadas: dia.horas_trabalhadas,
          cache_dia: dia.cache_dia,
          gastos_extras: dia.valor_gasto_extra,
          descontos: dia.valor_desconto,
          total_dia: (dia.cache_dia || 0) + (dia.valor_gasto_extra || 0) - (dia.valor_desconto || 0),
          respostas_formulario: dia.respostas_formulario.map(r => ({
            pergunta: r.campo.label,
            resposta: r.resposta
          }))
        }));

        // 2. Calcula os totais financeiros somando as diárias
        const financeiroPromotora = diarias.reduce((acc, dia) => {
          acc.cache_total += (dia.cache_dia || 0);
          acc.gastos_extras_total += (dia.valor_gasto_extra || 0);
          acc.descontos_total += (dia.valor_desconto || 0);
          acc.valor_final_calculado += (dia.cache_dia || 0) + (dia.valor_gasto_extra || 0) - (dia.valor_desconto || 0);
          return acc;
        }, {
          cache_total: 0,
          gastos_extras_total: 0,
          descontos_total: 0,
          valor_final_calculado: 0
        });

        // 3. Calcula o total de horas somando as diárias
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

      return {
        evento_id: evento.id,
        tipo_evento: evento.tipo_evento,
        cliente: (evento as any).cliente?.nome_fantasia,
        relatorio_promotoras: relatorioPromotoras
      };

    } catch (error: any) {
      console.error("Erro ao gerar relatório de atividades:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  // Gera um relatório financeiro consolidado para um evento.
  async gerarRelatorioFinanceiroEvento(eventoId: number) {
    try {
      const evento = await Evento.findByPk(eventoId);
      if (!evento) throw new Error('Evento não encontrado.');

      const custoFornecedores = (await EventoFornecedor.sum('valor', {
        where: { evento_id: eventoId }
      })) || 0; // Garante 0 se for null

      // --- CÁLCULO DO CUSTO DE PROMOTORAS REFATORADO ---
      // 1. Busca todas as alocações e suas diárias
      const alocacoes = await EventoPromotora.findAll({
        where: { evento_id: eventoId },
        include: [{ model: DiaTrabalhoPromotora, as: 'diarias' }]
      });

      // 2. Soma o total de todas as diárias de todas as alocações
      const custoPromotoras = alocacoes.reduce((totalEvento, alocacao) => {
        const totalPromotora = (alocacao as any).diarias.reduce((totalDiarias: number, dia: DiaTrabalhoPromotora) => {
          const totalDia = (dia.cache_dia || 0) + (dia.valor_gasto_extra || 0) - (dia.valor_desconto || 0);
          return totalDiarias + totalDia;
        }, 0);
        return totalEvento + totalPromotora;
      }, 0);
      // ----------------------------------------------------
      
      const despesasTotais = custoFornecedores + custoPromotoras;
      const lucroCalculado = evento.valor - despesasTotais;

      return {
        evento_id: evento.id,
        tipo_evento: evento.tipo_evento,
        receita: {
          valor_contratado: evento.valor,
          valor_efetivamente_recebido: evento.valor_recebido,
        },
        despesas: {
          custo_total_fornecedores: custoFornecedores,
          custo_total_promotoras: custoPromotoras, // <-- Novo valor calculado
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
    // ... (nenhuma alteração necessária aqui)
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
      const eventos = await Evento.findAll({
        include: [
          // --- INCLUDE DE PROMOTORAS REFATORADO ---
          { 
            model: EventoPromotora, 
            as: 'detalhesPromotoras', 
            attributes: ['id'], // Não precisamos dos atributos financeiros aqui
            include: [{
              model: DiaTrabalhoPromotora,
              as: 'diarias',
              attributes: ['cache_dia', 'valor_gasto_extra', 'valor_desconto'] // Só o que precisamos
            }]
          },
          // ------------------------------------------
          { 
            model: EventoFornecedor, 
            as: 'detalhesFornecedores', 
            attributes: ['valor'] 
          }
        ]
      });

      const relatorio: { [key: string]: any } = {};

      for (const evento of eventos) {
        const tipo = (evento as any).tipo_evento;
        if (!relatorio[tipo]) {
          relatorio[tipo] = {
            tipo_evento: tipo,
            quantidade_eventos: 0,
            receita_total: 0,
            custo_total: 0,
            lucro_total: 0
          };
        }

        // --- CÁLCULO DE CUSTO PROMOTORAS REFATORADO ---
        const custoPromotoras = (evento as any).detalhesPromotoras.reduce((totalEvento: number, alocacao: any) => {
          const totalPromotora = alocacao.diarias.reduce((totalDiarias: number, dia: DiaTrabalhoPromotora) => {
            const totalDia = (dia.cache_dia || 0) + (dia.valor_gasto_extra || 0) - (dia.valor_desconto || 0);
            return totalDiarias + totalDia;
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
    // ... (nenhuma alteração necessária aqui)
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