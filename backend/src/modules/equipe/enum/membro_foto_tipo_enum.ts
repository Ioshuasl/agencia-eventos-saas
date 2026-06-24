export const MEMBRO_FOTO_TIPO = {
  ROSTO: 'rosto',
  CORPO_INTEIRO: 'corpo_inteiro',
} as const;

export const MEMBRO_FOTO_TIPO_VALUES = [
  MEMBRO_FOTO_TIPO.ROSTO,
  MEMBRO_FOTO_TIPO.CORPO_INTEIRO,
] as const;

export type MembroFotoTipo = (typeof MEMBRO_FOTO_TIPO_VALUES)[number];

/** Mínimo de fotos por tipo para função promotora (RF011e1). */
export const MEMBRO_FOTO_MIN_POR_TIPO = 3;

/** Nome canônico da função promotora na tabela `funcoes`. */
export const PROMOTORA_FUNCAO_NOME = 'Promotora';
