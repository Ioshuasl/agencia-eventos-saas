export const CLIENTE_CLASSIFICACAO = {
  CORPORATIVO: 'corporativo',
  SOCIAL: 'social',
  ARTISTICO: 'artistico',
  INSTITUCIONAL: 'institucional',
} as const;

export type ClienteClassificacao =
  (typeof CLIENTE_CLASSIFICACAO)[keyof typeof CLIENTE_CLASSIFICACAO];

export const CLIENTE_CLASSIFICACAO_VALUES = Object.values(CLIENTE_CLASSIFICACAO) as [
  ClienteClassificacao,
  ...ClienteClassificacao[],
];
