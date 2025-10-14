import {
  Evento,
  EventoPromotora,
  Promotora,
  RegistroPonto,
  EventoFornecedor,
  Cliente,
  Avaliacao,
  LancamentoFinanceiro
} from '../models';
import { TipoRegistroEnum } from '../interfaces/TipoRegistroEnum';
import sequelize from '../config/database';
import { Op } from 'sequelize';

class RelatorioController {

  // Gera um relatório detalhado das atividades de todas as promotoras em um evento.
  async gerarRelatorioAtividadesPromotoras(eventoId: number) {
    try {
      // A consulta principal agora parte do Evento e inclui tudo de forma aninhada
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
            attributes: ['id', 'cache', 'gastos_extras', 'descontos', 'valor_pago'],
            include: [{
              model: Promotora,
              as: 'promotora',
              attributes: ['id', 'nome'],
              include: [{
                model: RegistroPonto,
                as: 'registros_ponto',
                attributes: ['hora_registro', 'tipo_registro', 'localizacao']
              }]
            }]
          }
        ],
        order: [
          // Ordena as participações e os registros de ponto dentro da consulta
          [{ model: EventoPromotora, as: 'detalhesPromotoras' }, 'id', 'ASC'],
          [{ model: EventoPromotora, as: 'detalhesPromotoras' }, { model: Promotora, as: 'promotora' }, { model: RegistroPonto, as: 'registros_ponto' }, 'hora_registro', 'ASC']
        ]
      });

      if (!evento) {
        throw new Error('Evento não encontrado.');
      }

      // Agora o TypeScript entende a estrutura aninhada
      const participacoes = (evento as any).detalhesPromotoras || [];

      const relatorioPromotoras = participacoes.map((p: EventoPromotora) => {
        // Acessamos os dados aninhados com segurança usando optional chaining (?.)
        const promotora = (p as any).promotora;
        const registros = promotora?.registros_ponto || [];
        const pontosPorDia: { [key: string]: any[] } = {};

        registros.forEach((registro: RegistroPonto) => {
          const dia = new Date(registro.hora_registro).toISOString().split('T')[0];
          if (!pontosPorDia[dia]) {
            pontosPorDia[dia] = [];
          }
          pontosPorDia[dia].push(registro);
        });

        let totalHorasTrabalhadas = 0;
        const detalhesDosDias = [];

        for (const dia in pontosPorDia) {
          const registrosDoDia = pontosPorDia[dia];
          let horasNoDia = 0;
          let pontoEntrada: RegistroPonto | null = null;

          for (const registro of registrosDoDia) {
            if (registro.tipo_registro === TipoRegistroEnum.Entrada && !pontoEntrada) {
              pontoEntrada = registro;
            } else if (registro.tipo_registro === TipoRegistroEnum.Saida && pontoEntrada) {
              const diffMs = new Date(registro.hora_registro).getTime() - new Date(pontoEntrada.hora_registro).getTime();
              horasNoDia += diffMs / (1000 * 60 * 60);
              pontoEntrada = null;
            }
          }
          totalHorasTrabalhadas += horasNoDia;
          detalhesDosDias.push({
            dia: dia,
            horas_trabalhadas_no_dia: horasNoDia.toFixed(2),
            registros: registrosDoDia.map(r => ({ tipo: r.tipo_registro, horario: r.hora_registro }))
          });
        }
        
        const valorCalculado = Number(p.cache) + p.gastos_extras - p.descontos;

        return {
          promotora_id: promotora?.id,
          nome_promotora: promotora?.nome,
          financeiro_promotora: {
            cache: p.cache,
            gastos_extras: p.gastos_extras,
            descontos: p.descontos,
            valor_final_calculado: valorCalculado
          },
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

      const custoFornecedores = await EventoFornecedor.sum('valor', {
        where: { evento_id: eventoId }
      });

      const custoPromotoras = await EventoPromotora.sum('valor_pago', {
        where: { evento_id: eventoId }
      });
      
      const despesasTotais = (custoFornecedores) + (custoPromotoras);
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
   * @Dados Mostra o total gasto, número de eventos e a avaliação média de cada cliente.
   */
  async gerarRelatorioAnaliseClientes() {
    try {
      const clientes = await Cliente.findAll({
        attributes: [
          'id',
          'nome_fantasia',
          [sequelize.fn('COUNT', sequelize.col('eventos.id')), 'total_eventos'],
          [sequelize.fn('SUM', sequelize.col('eventos.valor')), 'receita_total']
        ],
        include: [
          { model: Evento, as: 'eventos', attributes: [] }, // Usado apenas para agregação
          { model: Avaliacao, as: 'avaliacoes', attributes: [] }
        ],
        group: ['cliente.id'],
        order: [[sequelize.literal('receita_total'), 'DESC']],
        subQuery: false
      });

      // Adicionar a média de avaliação separadamente para simplicidade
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
          { model: EventoPromotora, as: 'detalhesPromotoras', attributes: ['valor_pago'] },
          { model: EventoFornecedor, as: 'detalhesFornecedores', attributes: ['valor'] }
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

        const custoPromotoras = (evento as any).detalhesPromotoras.reduce((acc: number, p: any) => acc + parseFloat(p.valor_pago), 0);
        const custoFornecedores = (evento as any).detalhesFornecedores.reduce((acc: number, f: any) => acc + parseFloat(f.valor), 0);
        const custoTotalEvento = custoPromotoras + custoFornecedores;
        const lucroEvento = parseFloat((evento as any).valor) - custoTotalEvento;

        relatorio[tipo].quantidade_eventos += 1;
        relatorio[tipo].receita_total += parseFloat((evento as any).valor);
        relatorio[tipo].custo_total += custoTotalEvento;
        relatorio[tipo].lucro_total += lucroEvento;
      }
      
      // Converte o objeto em um array e calcula a margem de lucro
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
   * @Dados Mostra o total recebido, pago, pendente e o saldo final.
   */
  async gerarRelatorioFluxoDeCaixa(dataInicio: Date, dataFim: Date) {
    try {
      const totalRecebido = await LancamentoFinanceiro.sum('valor', {
        where: { tipo: 'receber', status: 'recebido', data_liquidacao: { [Op.between]: [dataInicio, dataFim] } }
      });

      const totalPago = await LancamentoFinanceiro.sum('valor', {
        where: { tipo: 'pagar', status: 'pago', data_liquidacao: { [Op.between]: [dataInicio, dataFim] } }
      });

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
          total_recebido: totalRecebido || 0,
          total_pago: totalPago || 0,
          saldo_do_periodo: (totalRecebido || 0) - (totalPago || 0),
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