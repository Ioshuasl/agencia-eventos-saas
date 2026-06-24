export const NOTA_FISCAL_TIPO = {

  ENTRADA: 'entrada',

  SAIDA: 'saida',

} as const;



export type NotaFiscalTipo = (typeof NOTA_FISCAL_TIPO)[keyof typeof NOTA_FISCAL_TIPO];



export const NOTA_FISCAL_TIPO_VALUES = Object.values(NOTA_FISCAL_TIPO) as [

  NotaFiscalTipo,

  ...NotaFiscalTipo[],

];

