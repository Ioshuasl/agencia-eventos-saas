export const CLIENTE_TIPO = {
  PF: 'PF',
  PJ: 'PJ',
} as const;

export type ClienteTipo = (typeof CLIENTE_TIPO)[keyof typeof CLIENTE_TIPO];

export const CLIENTE_TIPO_VALUES = Object.values(CLIENTE_TIPO) as [
  ClienteTipo,
  ...ClienteTipo[],
];
