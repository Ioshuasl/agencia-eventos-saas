export const DIARIA_TIPO_PAGAMENTO = {
  HORA: 'hora',
  DIARIA: 'diaria',
  CACHE: 'cache',
} as const;

export type DiariaTipoPagamento =
  (typeof DIARIA_TIPO_PAGAMENTO)[keyof typeof DIARIA_TIPO_PAGAMENTO];

export const DIARIA_TIPO_PAGAMENTO_VALUES = Object.values(DIARIA_TIPO_PAGAMENTO) as [
  DiariaTipoPagamento,
  ...DiariaTipoPagamento[],
];
