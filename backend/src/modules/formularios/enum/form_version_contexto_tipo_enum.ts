/** Contexto de associação da versão — RF026. */
export const FORM_VERSION_CONTEXTO_TIPO = {
  EVENTO: 'evento',
  DIARIA: 'diaria',
  TIPO_PONTO: 'tipo_ponto',
} as const;

export type FormVersionContextoTipo =
  (typeof FORM_VERSION_CONTEXTO_TIPO)[keyof typeof FORM_VERSION_CONTEXTO_TIPO];

export const FORM_VERSION_CONTEXTO_TIPO_VALUES = Object.values(
  FORM_VERSION_CONTEXTO_TIPO,
) as [FormVersionContextoTipo, ...FormVersionContextoTipo[]];
