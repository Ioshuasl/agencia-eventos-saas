export const RELATORIO_DOMINIO = {
  FORMULARIOS: 'formularios',
  FINANCEIRO: 'financeiro',
  OPERACIONAL: 'operacional',
} as const;

export type RelatorioDominio = (typeof RELATORIO_DOMINIO)[keyof typeof RELATORIO_DOMINIO];

export const RELATORIO_DOMINIO_VALUES = Object.values(RELATORIO_DOMINIO) as [
  RelatorioDominio,
  ...RelatorioDominio[],
];
