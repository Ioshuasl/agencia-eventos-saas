export const PONTO_STATUS_VALIDACAO = {
  PENDENTE: 'pendente',
  VALIDADO: 'validado',
  REJEITADO: 'rejeitado',
} as const;

export const PONTO_STATUS_VALIDACAO_VALUES = [
  PONTO_STATUS_VALIDACAO.PENDENTE,
  PONTO_STATUS_VALIDACAO.VALIDADO,
  PONTO_STATUS_VALIDACAO.REJEITADO,
] as const;

export type PontoStatusValidacao = (typeof PONTO_STATUS_VALIDACAO_VALUES)[number];
