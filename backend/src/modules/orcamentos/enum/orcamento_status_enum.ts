export const ORCAMENTO_STATUS = {
  RASCUNHO: 'rascunho',
  PENDENTE: 'pendente',
  APROVADO: 'aprovado',
  CANCELADO: 'cancelado',
} as const;

export type OrcamentoStatus = (typeof ORCAMENTO_STATUS)[keyof typeof ORCAMENTO_STATUS];

export const ORCAMENTO_STATUS_VALUES = Object.values(ORCAMENTO_STATUS) as [
  OrcamentoStatus,
  ...OrcamentoStatus[],
];
