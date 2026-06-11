export const RECEITA_PARCELA_STATUS = {
  PENDENTE: 'pendente',
  PAGO: 'pago',
  VENCIDO: 'vencido',
} as const;

export type ReceitaParcelaStatus =
  (typeof RECEITA_PARCELA_STATUS)[keyof typeof RECEITA_PARCELA_STATUS];

export const RECEITA_PARCELA_STATUS_VALUES = Object.values(RECEITA_PARCELA_STATUS) as [
  ReceitaParcelaStatus,
  ...ReceitaParcelaStatus[],
];
