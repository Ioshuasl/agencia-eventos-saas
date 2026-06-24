import type {
  FinanceiroGraficos,
  FinanceiroMargensAgregadas,
  FinanceiroResumoAgregado,
} from '../interfaces/financeiro_grafico_interface.js';
import { financeiroVisaoRepository } from '../repositories/financeiro_visao_repository.js';
import type { FinanceiroGraficosQuerySchema } from '../schemas/financeiro_visao_schema.js';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function todayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildMargens(receitasTotal: number, despesasTotal: number): FinanceiroMargensAgregadas {
  const margemBruta = roundMoney(receitasTotal - despesasTotal);
  const margemPercentual =
    receitasTotal > 0 ? roundMoney((margemBruta / receitasTotal) * 100) : null;

  return {
    receitas_total: receitasTotal,
    despesas_total: despesasTotal,
    margem_bruta: margemBruta,
    margem_percentual: margemPercentual,
  };
}

export class FinanceiroGraficoService {
  async getResumoFinanceiro(): Promise<FinanceiroResumoAgregado> {
    const [totaisPagos, pendenciasRecebimento, pendenciasDespesas, saldoPagamentosMembros] =
      await Promise.all([
        financeiroVisaoRepository.getTotaisPagos(),
        financeiroVisaoRepository.getPendenciasRecebimento(),
        financeiroVisaoRepository.getPendenciasDespesas(),
        financeiroVisaoRepository.getSaldoPagamentosMembros(),
      ]);

    const receitasPagas = totaisPagos.receitas;
    const despesasPagas = totaisPagos.despesas;
    const pendenciasPagamento = roundMoney(pendenciasDespesas + saldoPagamentosMembros);
    const pendencias = pendenciasPagamento;
    const saldo = roundMoney(receitasPagas - despesasPagas - pendencias);

    return {
      receitas_pagas: receitasPagas,
      despesas_pagas: despesasPagas,
      pendencias_recebimento: pendenciasRecebimento,
      pendencias_pagamento: pendenciasPagamento,
      saldo,
    };
  }

  async getMargensPeriodo(
    dataInicio: string,
    dataFim: string,
  ): Promise<FinanceiroMargensAgregadas> {
    const totais = await financeiroVisaoRepository.getTotaisPeriodo(dataInicio, dataFim);
    return buildMargens(totais.receitas, totais.despesas);
  }

  async getGraficos(query: FinanceiroGraficosQuerySchema): Promise<FinanceiroGraficos> {
    const dataInicio = query.data_inicio;
    const dataFim = query.data_fim ?? todayDateOnly();

    const [receitasPorPeriodo, despesasPorPeriodo, totais] = await Promise.all([
      financeiroVisaoRepository.getReceitasPorPeriodo(dataInicio, dataFim),
      financeiroVisaoRepository.getDespesasPorPeriodo(dataInicio, dataFim),
      financeiroVisaoRepository.getTotaisPeriodo(dataInicio, dataFim),
    ]);

    const curva_caixa = financeiroVisaoRepository.buildCurvaCaixa(
      dataInicio,
      dataFim,
      receitasPorPeriodo,
      despesasPorPeriodo,
    );

    return {
      periodo: { data_inicio: dataInicio, data_fim: dataFim },
      curva_caixa,
      margens: buildMargens(totais.receitas, totais.despesas),
    };
  }
}

export const financeiroGraficoService = new FinanceiroGraficoService();
