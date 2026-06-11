export const DESPESA_STATUS = {
  PENDENTE: 'pendente',
  PARCIAL: 'parcial',
  PAGA: 'paga',
  CANCELADA: 'cancelada',
} as const;

export type DespesaStatus = (typeof DESPESA_STATUS)[keyof typeof DESPESA_STATUS];

export const DESPESA_STATUS_VALUES = Object.values(DESPESA_STATUS) as [
  DespesaStatus,
  ...DespesaStatus[],
];
