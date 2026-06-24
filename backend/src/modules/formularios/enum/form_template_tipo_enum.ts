/** Tipos de template — RF022 (entrada/saída/relatório) + custom. */
export const FORM_TEMPLATE_TIPO = {
  ENTRADA: 'entrada',
  SAIDA: 'saida',
  RELATORIO: 'relatorio',
  CUSTOM: 'custom',
} as const;

export type FormTemplateTipo = (typeof FORM_TEMPLATE_TIPO)[keyof typeof FORM_TEMPLATE_TIPO];

export const FORM_TEMPLATE_TIPO_VALUES = Object.values(FORM_TEMPLATE_TIPO) as [
  FormTemplateTipo,
  ...FormTemplateTipo[],
];
