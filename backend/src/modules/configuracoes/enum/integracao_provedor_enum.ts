export const INTEGRACAO_PROVEDOR = {
  EVOLUTION: 'evolution',
  BRADESCO: 'bradesco',
  OPENAI: 'openai',
  OUTRO: 'outro',
} as const;

export type IntegracaoProvedor =
  (typeof INTEGRACAO_PROVEDOR)[keyof typeof INTEGRACAO_PROVEDOR];

export const INTEGRACAO_PROVEDOR_VALUES = Object.values(INTEGRACAO_PROVEDOR) as [
  IntegracaoProvedor,
  ...IntegracaoProvedor[],
];
