export const EVENTO_DURACAO_TIPO = {
  CURTO: 'curto',
  MEDIO: 'medio',
  LONGO: 'longo',
} as const;

export type EventoDuracaoTipo = (typeof EVENTO_DURACAO_TIPO)[keyof typeof EVENTO_DURACAO_TIPO];

export const EVENTO_DURACAO_TIPO_VALUES = Object.values(EVENTO_DURACAO_TIPO) as [
  EventoDuracaoTipo,
  ...EventoDuracaoTipo[],
];
