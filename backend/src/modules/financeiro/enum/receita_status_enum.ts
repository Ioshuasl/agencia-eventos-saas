export const RECEITA_STATUS = {
  PENDENTE: 'pendente',
  PARCIAL: 'parcial',
  QUITADA: 'quitada',
  CANCELADA: 'cancelada',
} as const;

export type ReceitaStatus = (typeof RECEITA_STATUS)[keyof typeof RECEITA_STATUS];

export const RECEITA_STATUS_VALUES = Object.values(RECEITA_STATUS) as [
  ReceitaStatus,
  ...ReceitaStatus[],
];
