export const PIX_TIPO = {
  CPF: 'cpf',
  EMAIL: 'email',
  TELEFONE: 'telefone',
  ALEATORIA: 'aleatoria',
} as const;

export type PixTipo = (typeof PIX_TIPO)[keyof typeof PIX_TIPO];

export const PIX_TIPO_VALUES = Object.values(PIX_TIPO) as [PixTipo, ...PixTipo[]];
