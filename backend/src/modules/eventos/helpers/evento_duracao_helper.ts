import { differenceInCalendarDays } from 'date-fns';
import { EVENTO_DURACAO_TIPO, type EventoDuracaoTipo } from '../enum/index.js';

/** RNF005 — eventos longos até ~6 meses; RF007 — classificação por duração. */
export const MAX_EVENTO_DURACAO_DIAS = 183;

export function inferDuracaoTipo(dataInicio: Date, dataFim: Date): EventoDuracaoTipo {
  const days = differenceInCalendarDays(dataFim, dataInicio);
  if (days <= 1) return EVENTO_DURACAO_TIPO.CURTO;
  if (days <= 30) return EVENTO_DURACAO_TIPO.MEDIO;
  return EVENTO_DURACAO_TIPO.LONGO;
}

export function resolveDuracaoTipo(
  dataInicio: Date,
  dataFim: Date,
  explicit: EventoDuracaoTipo | null | undefined,
): EventoDuracaoTipo {
  if (explicit) return explicit;
  return inferDuracaoTipo(dataInicio, dataFim);
}
