export interface FinanceiroGraficosPeriodo {
  data_inicio: string;
  data_fim: string;
}

export interface CurvaCaixaPonto {
  periodo: string;
  receitas: number;
  despesas: number;
  saldo: number;
}

export interface FinanceiroMargensAgregadas {
  receitas_total: number;
  despesas_total: number;
  margem_bruta: number;
  margem_percentual: number | null;
}

export interface FinanceiroGraficos {
  periodo: FinanceiroGraficosPeriodo;
  curva_caixa: CurvaCaixaPonto[];
  margens: FinanceiroMargensAgregadas;
}

export interface FinanceiroResumoAgregado {
  receitas_pagas: number;
  despesas_pagas: number;
  pendencias_recebimento: number;
  pendencias_pagamento: number;
  saldo: number;
}
