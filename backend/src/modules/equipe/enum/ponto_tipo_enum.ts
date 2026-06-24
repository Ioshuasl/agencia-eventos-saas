export const PONTO_TIPO = {
  ENTRADA: 'entrada',
  INTERVALO_INICIO: 'intervalo_inicio',
  INTERVALO_FIM: 'intervalo_fim',
  SAIDA: 'saida',
} as const;

export const PONTO_TIPO_VALUES = [
  PONTO_TIPO.ENTRADA,
  PONTO_TIPO.INTERVALO_INICIO,
  PONTO_TIPO.INTERVALO_FIM,
  PONTO_TIPO.SAIDA,
] as const;

export type PontoTipo = (typeof PONTO_TIPO_VALUES)[number];
