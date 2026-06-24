export const EVENTO_MEMBRO_STATUS = {
  ALOCADO: 'alocado',
  CONFIRMADO: 'confirmado',
  CANCELADO: 'cancelado',
} as const;

export type EventoMembroStatus =
  (typeof EVENTO_MEMBRO_STATUS)[keyof typeof EVENTO_MEMBRO_STATUS];

export const EVENTO_MEMBRO_STATUS_VALUES = Object.values(EVENTO_MEMBRO_STATUS) as [
  EventoMembroStatus,
  ...EventoMembroStatus[],
];
