export interface RelatorioAtividadesInterface {
  promotora_nome: string;
  total_horas_trabalhadas: number;
  registros_ponto: any[];
}

export interface RelatorioFinanceiroEventoInterface {
  total_receitas: number;
  total_despesas: number;
  saldo: number;
  detalhes: any[];
}

export interface RelatorioAnaliseClientesInterface {
  cliente_nome: string;
  total_eventos: number;
  valor_total_gasto: number;
}

export interface RelatorioRentabilidadeInterface {
  tipo_evento: string;
  rentabilidade_media: number;
}

export interface RelatorioFluxoCaixaInterface {
  data: string;
  total_entradas: number;
  total_saidas: number;
  saldo_diario: number;
}