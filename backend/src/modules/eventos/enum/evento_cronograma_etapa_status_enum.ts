export const EVENTO_CRONOGRAMA_ETAPA_STATUS = {
  PENDENTE: 'pendente',
  EM_ANDAMENTO: 'em_andamento',
  CONCLUIDA: 'concluida',
  ATRASADA: 'atrasada',
} as const;

export type EventoCronogramaEtapaStatus =
  (typeof EVENTO_CRONOGRAMA_ETAPA_STATUS)[keyof typeof EVENTO_CRONOGRAMA_ETAPA_STATUS];

export const EVENTO_CRONOGRAMA_ETAPA_STATUS_VALUES = Object.values(
  EVENTO_CRONOGRAMA_ETAPA_STATUS,
) as [EventoCronogramaEtapaStatus, ...EventoCronogramaEtapaStatus[]];
