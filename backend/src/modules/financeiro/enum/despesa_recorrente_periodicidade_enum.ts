export const DESPESA_RECORRENTE_PERIODICIDADE = {
  MENSAL: 'mensal',
  SEMANAL: 'semanal',
  ANUAL: 'anual',
} as const;

export type DespesaRecorrentePeriodicidade =
  (typeof DESPESA_RECORRENTE_PERIODICIDADE)[keyof typeof DESPESA_RECORRENTE_PERIODICIDADE];

export const DESPESA_RECORRENTE_PERIODICIDADE_VALUES = Object.values(
  DESPESA_RECORRENTE_PERIODICIDADE,
) as [DespesaRecorrentePeriodicidade, ...DespesaRecorrentePeriodicidade[]];
