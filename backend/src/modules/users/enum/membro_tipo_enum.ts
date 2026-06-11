export const MEMBRO_TIPO = {
  FREELANCER: 'freelancer',
  FIXO: 'fixo',
} as const;

export type MembroTipo = (typeof MEMBRO_TIPO)[keyof typeof MEMBRO_TIPO];

export const MEMBRO_TIPO_VALUES = Object.values(MEMBRO_TIPO) as [MembroTipo, ...MembroTipo[]];
