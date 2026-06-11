export const EVENTO_STATUS = {
  PLANEJAMENTO: 'planejamento',
  EM_ANDAMENTO: 'em_andamento',
  FINALIZADO: 'finalizado',
  CANCELADO: 'cancelado',
} as const;

export type EventoStatus = (typeof EVENTO_STATUS)[keyof typeof EVENTO_STATUS];

export const EVENTO_STATUS_VALUES = Object.values(EVENTO_STATUS) as [
  EventoStatus,
  ...EventoStatus[],
];
