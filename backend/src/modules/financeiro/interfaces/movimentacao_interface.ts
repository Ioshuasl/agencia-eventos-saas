export const MOVIMENTACAO_TIPO = {
  RECEBER: 'receber',
  PAGAR: 'pagar',
} as const;

export type MovimentacaoTipo = (typeof MOVIMENTACAO_TIPO)[keyof typeof MOVIMENTACAO_TIPO];

export const MOVIMENTACAO_TIPO_VALUES = Object.values(MOVIMENTACAO_TIPO) as [
  MovimentacaoTipo,
  ...MovimentacaoTipo[],
];

export type MovimentacaoStatus =
  | 'pendente'
  | 'pago'
  | 'vencido'
  | 'parcial'
  | 'paga'
  | 'cancelada';

export interface MovimentacaoContraparte {
  tipo: 'cliente' | 'membro' | 'fornecedor';
  id: number;
  nome: string;
}

export interface MovimentacaoItem {
  id: number;
  tipo: MovimentacaoTipo;
  origem_id: number;
  descricao: string;
  valor: number;
  data: string;
  status: MovimentacaoStatus;
  evento_id: number | null;
  evento_nome: string | null;
  contraparte: MovimentacaoContraparte | null;
}

export interface MovimentacaoTotais {
  receber: number;
  pagar: number;
  saldo: number;
}

export interface MovimentacaoListResponse {
  items: MovimentacaoItem[];
  total: number;
  page: number;
  limit: number;
  totais: MovimentacaoTotais;
}

export interface ListMovimentacoesFilters {
  data_inicio?: string;
  data_fim?: string;
  evento_id?: number;
  tipo?: MovimentacaoTipo;
  status?: MovimentacaoStatus;
}
