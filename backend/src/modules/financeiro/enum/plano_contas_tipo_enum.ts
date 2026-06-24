export const PLANO_CONTAS_TIPO = {

  RECEITA: 'receita',

  DESPESA: 'despesa',

} as const;



export type PlanoContasTipo = (typeof PLANO_CONTAS_TIPO)[keyof typeof PLANO_CONTAS_TIPO];



export const PLANO_CONTAS_TIPO_VALUES = Object.values(PLANO_CONTAS_TIPO) as [

  PlanoContasTipo,

  ...PlanoContasTipo[],

];

