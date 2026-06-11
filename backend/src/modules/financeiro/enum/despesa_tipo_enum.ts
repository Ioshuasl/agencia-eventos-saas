export const DESPESA_TIPO = {
  FORNECEDOR: 'fornecedor',
  EQUIPE: 'equipe',
  RECORRENTE: 'recorrente',
} as const;

export type DespesaTipo = (typeof DESPESA_TIPO)[keyof typeof DESPESA_TIPO];

export const DESPESA_TIPO_VALUES = Object.values(DESPESA_TIPO) as [DespesaTipo, ...DespesaTipo[]];
