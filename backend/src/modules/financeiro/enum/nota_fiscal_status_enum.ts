export const NOTA_FISCAL_STATUS = {

  PENDENTE: 'pendente',

  EMITIDA: 'emitida',

  CANCELADA: 'cancelada',

} as const;



export type NotaFiscalStatus = (typeof NOTA_FISCAL_STATUS)[keyof typeof NOTA_FISCAL_STATUS];



export const NOTA_FISCAL_STATUS_VALUES = Object.values(NOTA_FISCAL_STATUS) as [

  NotaFiscalStatus,

  ...NotaFiscalStatus[],

];

