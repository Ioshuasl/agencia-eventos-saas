/** Tipos de campo dinâmico — RF024. */
export const FORM_FIELD_TIPO = {
  TEXTO: 'texto',
  NUMERO: 'numero',
  DATA: 'data',
  SELECAO: 'selecao',
  CHECKBOX: 'checkbox',
  IMAGEM: 'imagem',
} as const;

export type FormFieldTipo = (typeof FORM_FIELD_TIPO)[keyof typeof FORM_FIELD_TIPO];

export const FORM_FIELD_TIPO_VALUES = Object.values(FORM_FIELD_TIPO) as [
  FormFieldTipo,
  ...FormFieldTipo[],
];
